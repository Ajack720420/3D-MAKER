import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import JSZip from 'jszip';
import { BuiltVehicleAssembly, ExportPartId } from './vehicleTypes';

export interface PartStat {
  id: ExportPartId;
  nodeName: string;
  label: string;
  triangles: number;
  vertices: number;
}

export interface AssemblyStats {
  totalTriangles: number;
  totalVertices: number;
  parts: PartStat[];
}

function countObjectStats(root: THREE.Object3D): { triangles: number; vertices: number } {
  let triangles = 0;
  let vertices = 0;
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.geometry) {
      const geo = obj.geometry;
      const pos = geo.getAttribute('position');
      if (pos) {
        vertices += pos.count;
        if (geo.index) {
          triangles += Math.floor(geo.index.count / 3);
        } else {
          triangles += Math.floor(pos.count / 3);
        }
      }
    }
  });
  return { triangles, vertices };
}

export function computeAssemblyStats(vehicle: BuiltVehicleAssembly): AssemblyStats {
  const parts: PartStat[] = [];

  const isMoto = vehicle.meta.category === 'motorcycle';
  const coreEntries: Array<{
    id: ExportPartId;
    nodeName: string;
    label: string;
    group: THREE.Group;
  }> = [
    {
      id: 'bodyMain',
      nodeName: isMoto ? 'Bike_Chassis_Main' : 'Car_Body_Main',
      label: isMoto ? 'Chassis, Engine & Wheels' : 'Main Body & Wheels',
      group: vehicle.bodyMain,
    },
    {
      id: 'hood',
      nodeName: isMoto ? 'FuelTank_Airbox_Cover' : 'Hood_Engine_Roof',
      label: isMoto ? 'Fuel Tank / Airbox Cover' : 'Engine Roof / Hood',
      group: vehicle.hoodAssembly,
    },
    { id: 'headlights', nodeName: 'Headlights_Assembly', label: 'Headlights', group: vehicle.headlightsAssembly },
    { id: 'taillights', nodeName: 'Taillights_Assembly', label: 'Taillights', group: vehicle.taillightsAssembly },
  ];

  for (const entry of coreEntries) {
    const c = countObjectStats(entry.group);
    parts.push({
      id: entry.id,
      nodeName: entry.nodeName,
      label: entry.label,
      triangles: c.triangles,
      vertices: c.vertices,
    });
  }

  for (const spec of vehicle.doorSpecs) {
    const c = countObjectStats(vehicle.doorsMap[spec.id]);
    parts.push({
      id: spec.id,
      nodeName: spec.nodeName,
      label: spec.label,
      triangles: c.triangles,
      vertices: c.vertices,
    });
  }

  const totalTriangles = parts.reduce((acc, p) => acc + p.triangles, 0);
  const totalVertices = parts.reduce((acc, p) => acc + p.vertices, 0);
  return { totalTriangles, totalVertices, parts };
}

/**
 * Serializes any Three.js Object3D into a valid binary glTF 2.0 (.glb) ArrayBuffer
 * with embedded custom PBR textures.
 */
export function exportObjectToGlbBuffer(object: THREE.Object3D): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const exporter = new GLTFExporter();
    exporter.parse(
      object,
      (result) => {
        if (result instanceof ArrayBuffer) {
          // Verify binary glTF magic header ("glTF" = 0x46546c67 little-endian)
          const magic = new DataView(result).getUint32(0, true);
          if (magic !== 0x46546c67) {
            reject(new Error('Invalid GLB binary header generated'));
            return;
          }
          resolve(result);
        } else {
          reject(new Error('Expected binary GLB ArrayBuffer output'));
        }
      },
      (err) => reject(err instanceof Error ? err : new Error(String(err))),
      {
        binary: true,
        onlyVisible: true,
        includeCustomExtensions: false,
      },
    );
  });
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Temporarily snaps all 4 doors, the hinged engine roof (hood), and separate light assemblies
 * to their canonical closed pose during GLB serialization so exported 3D assets load cleanly
 * aligned in Blender, Unreal Engine, Unity, or Godot, then restores the live viewport transforms.
 */
async function withCanonicalPose<T>(
  vehicle: BuiltVehicleAssembly,
  task: () => Promise<T>,
): Promise<T> {
  const savedDoors = vehicle.doorSpecs.map((spec) => {
    const g = vehicle.doorsMap[spec.id];
    return {
      spec,
      pos: g.position.clone(),
      rotY: g.rotation.y,
    };
  });

  const savedHoodPos = vehicle.hoodAssembly.position.clone();
  const savedHoodRotX = vehicle.hoodAssembly.rotation.x;
  const savedHeadlightsPos = vehicle.headlightsAssembly.position.clone();
  const savedTaillightsPos = vehicle.taillightsAssembly.position.clone();
  const savedSteerY = vehicle.steeringPivot?.rotation.y ?? 0;
  const savedAtvSteerY = vehicle.atvFrontWheelPivots?.map((p) => p.rotation.y) ?? [];
  const savedKickX = vehicle.kickstandPivot?.rotation.x ?? Math.PI * 0.47;
  const savedKickZ = vehicle.kickstandPivot?.rotation.z ?? 0.04;
  const savedLeanZ = vehicle.leanGroup?.rotation.z ?? 0;

  try {
    for (const { spec } of savedDoors) {
      const g = vehicle.doorsMap[spec.id];
      g.position.set(spec.hingeX, spec.hingeY, spec.hingeZ);
      g.rotation.y = 0;
      g.updateMatrixWorld(true);
    }

    vehicle.hoodAssembly.position.set(...vehicle.hoodHinge);
    vehicle.hoodAssembly.rotation.x = 0;
    vehicle.hoodAssembly.updateMatrixWorld(true);

    vehicle.headlightsAssembly.position.set(0, 0, 0);
    vehicle.headlightsAssembly.updateMatrixWorld(true);

    vehicle.taillightsAssembly.position.set(0, 0, 0);
    vehicle.taillightsAssembly.updateMatrixWorld(true);

    if (vehicle.steeringPivot) {
      vehicle.steeringPivot.rotation.y = 0;
      vehicle.steeringPivot.updateMatrixWorld(true);
    }
    if (vehicle.atvFrontWheelPivots) {
      for (const wp of vehicle.atvFrontWheelPivots) {
        wp.rotation.y = 0;
        wp.updateMatrixWorld(true);
      }
    }
    if (vehicle.kickstandPivot) {
      vehicle.kickstandPivot.rotation.set(Math.PI * 0.47, 0, 0.04);
      vehicle.kickstandPivot.updateMatrixWorld(true);
    }
    if (vehicle.leanGroup) {
      vehicle.leanGroup.rotation.z = 0;
      vehicle.leanGroup.updateMatrixWorld(true);
    }

    return await task();
  } finally {
    for (const { spec, pos, rotY } of savedDoors) {
      const g = vehicle.doorsMap[spec.id];
      g.position.copy(pos);
      g.rotation.y = rotY;
      g.updateMatrixWorld(true);
    }
    vehicle.hoodAssembly.position.copy(savedHoodPos);
    vehicle.hoodAssembly.rotation.x = savedHoodRotX;
    vehicle.hoodAssembly.updateMatrixWorld(true);

    vehicle.headlightsAssembly.position.copy(savedHeadlightsPos);
    vehicle.headlightsAssembly.updateMatrixWorld(true);

    vehicle.taillightsAssembly.position.copy(savedTaillightsPos);
    vehicle.taillightsAssembly.updateMatrixWorld(true);

    if (vehicle.steeringPivot) {
      vehicle.steeringPivot.rotation.y = savedSteerY;
      vehicle.steeringPivot.updateMatrixWorld(true);
    }
    if (vehicle.atvFrontWheelPivots) {
      vehicle.atvFrontWheelPivots.forEach((wp, idx) => {
        wp.rotation.y = savedAtvSteerY[idx] ?? 0;
        wp.updateMatrixWorld(true);
      });
    }
    if (vehicle.kickstandPivot) {
      vehicle.kickstandPivot.rotation.set(savedKickX, 0, savedKickZ);
      vehicle.kickstandPivot.updateMatrixWorld(true);
    }
    if (vehicle.leanGroup) {
      vehicle.leanGroup.rotation.z = savedLeanZ;
      vehicle.leanGroup.updateMatrixWorld(true);
    }
  }
}

function resolvePartTarget(
  vehicle: BuiltVehicleAssembly,
  partId: 'full' | ExportPartId,
): { object: THREE.Object3D; filename: string } {
  const prefix = vehicle.meta.filePrefix;
  const isMoto = vehicle.meta.category === 'motorcycle';
  const isAtv = vehicle.meta.category === 'atv';
  const bodyName = isMoto ? 'Bike_Chassis_Main' : isAtv ? 'ATV_Chassis_Main' : 'Car_Body_Main';
  const hoodName = isMoto ? 'FuelTank_Airbox_Cover' : isAtv ? 'ATV_Front_Cargo_Hood' : 'Hood_Engine_Roof';
  if (partId === 'full') {
    return { object: vehicle.root, filename: `${prefix}_FullAssembly_8Parts.glb` };
  }
  if (partId === 'bodyMain') {
    return {
      object: vehicle.bodyMain,
      filename: `${prefix}_${bodyName}.glb`,
    };
  }
  if (partId === 'hood') {
    return {
      object: vehicle.hoodAssembly,
      filename: `${prefix}_${hoodName}.glb`,
    };
  }
  if (partId === 'headlights') {
    return { object: vehicle.headlightsAssembly, filename: `${prefix}_Headlights_Assembly.glb` };
  }
  if (partId === 'taillights') {
    return { object: vehicle.taillightsAssembly, filename: `${prefix}_Taillights_Assembly.glb` };
  }
  const doorSpec = vehicle.doorSpecs.find((d) => d.id === partId)!;
  return {
    object: vehicle.doorsMap[partId],
    filename: `${prefix}_${doorSpec.nodeName}.glb`,
  };
}

export async function downloadVehiclePartGlb(
  vehicle: BuiltVehicleAssembly,
  partId: 'full' | ExportPartId,
): Promise<{ filename: string; bytes: number }> {
  const { object, filename } = resolvePartTarget(vehicle, partId);
  const buffer = await withCanonicalPose(vehicle, () => exportObjectToGlbBuffer(object));
  const blob = new Blob([buffer], { type: 'model/gltf-binary' });
  triggerBlobDownload(blob, filename);
  return { filename, bytes: buffer.byteLength };
}

export async function downloadAllEightPartsZip(
  vehicle: BuiltVehicleAssembly,
): Promise<{ filename: string; bytes: number }> {
  const zip = new JSZip();
  const isMoto = vehicle.meta.category === 'motorcycle';
  const isAtv = vehicle.meta.category === 'atv';
  const bodyFile = isMoto ? 'Bike_Chassis_Main.glb' : isAtv ? 'ATV_Chassis_Main.glb' : 'Car_Body_Main.glb';
  const hoodFile = isMoto ? 'FuelTank_Airbox_Cover.glb' : isAtv ? 'ATV_Front_Cargo_Hood.glb' : 'Hood_Engine_Roof.glb';

  await withCanonicalPose(vehicle, async () => {
    const coreFiles: Array<{ name: string; obj: THREE.Object3D }> = [
      { name: bodyFile, obj: vehicle.bodyMain },
      { name: hoodFile, obj: vehicle.hoodAssembly },
      { name: 'Headlights_Assembly.glb', obj: vehicle.headlightsAssembly },
      { name: 'Taillights_Assembly.glb', obj: vehicle.taillightsAssembly },
    ];

    for (const file of coreFiles) {
      const buf = await exportObjectToGlbBuffer(file.obj);
      zip.file(file.name, buf);
    }

    for (const spec of vehicle.doorSpecs) {
      const doorBuf = await exportObjectToGlbBuffer(vehicle.doorsMap[spec.id]);
      zip.file(`${spec.nodeName}.glb`, doorBuf);
    }
  });

  const [hx, hy, hz] = vehicle.hoodHinge;
  const doorLines = vehicle.doorSpecs.map(
    (spec, idx) =>
      `  ${idx + 5}. ${spec.nodeName}.glb - ${spec.label} (hinge X:${spec.hingeX.toFixed(3)}, Y:${spec.hingeY.toFixed(3)}, Z:${spec.hingeZ.toFixed(3)})`,
  );

  const readme = [
    `${vehicle.meta.title} - 8-Part Exterior 3D Asset Package (glTF 2.0 Binary / .GLB)`,
    '===================================================================================',
    '',
    'Files included:',
    '  1. Car_Body_Main.glb       - Exterior widebody shell, greenhouse, sealed engine bay, diffuser & 4 wheels',
    `  2. Hood_Engine_Roof.glb    - Separate hinged engine roof/hood (rear cowl hinge X:${hx.toFixed(3)}, Y:${hy.toFixed(3)}, Z:${hz.toFixed(3)})`,
    '  3. Headlights_Assembly.glb - Separate front LED DRLs, optical projectors & amber markers (emissive ready)',
    '  4. Taillights_Assembly.glb - Separate rear crimson LED taillight assembly & ruby markers (emissive ready)',
    ...doorLines,
    '',
    'Import & Animation Instructions (Blender / Unity / Unreal / Godot):',
    '  - Units: 1.0 = 1 meter, Y-up, +Z forward.',
    '  - All 8 files share the exact same world origin (ground center = 0,0,0).',
    '  - Doors: Rotate each door node around its local Y axis to swing open on its hinge.',
    '  - Engine Roof / Hood: Rotate Hood_Engine_Roof around its local X axis (negative radians) to lift open.',
    '  - Night Lighting: Toggle or boost emissive strength on Headlights_Assembly & Taillights_Assembly and attach spot/point lights.',
    '  - All custom PBR materials & procedural textures are embedded inside each .glb.',
  ].join('\n');

  zip.file('README.txt', readme);

  const zipBlob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  const filename = `${vehicle.meta.filePrefix}_8Parts_GLB.zip`;
  triggerBlobDownload(zipBlob, filename);
  return { filename, bytes: zipBlob.size };
}
