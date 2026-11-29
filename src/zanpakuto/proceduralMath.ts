import {
  BladeArchetype,
  GuardParams,
  HiltParams,
  HiltStyle,
  ResolvedWeaponParams,
} from './types';

/**
 * Plain typed-array mesh representation.
 * Directly portable to Unity C# `new Mesh { vertices, normals, uv, triangles }`.
 */
export interface MeshData {
  positions: Float32Array;
  normals: Float32Array;
  uvs: Float32Array;
  indices: Uint32Array;
}

export interface PommelMeshBundle {
  metalMesh: MeshData;
  clothMesh: MeshData;
  ofudaMesh: MeshData;
  glowOrbMesh: MeshData;
}

export interface WeaponMetrics {
  totalLengthMeters: number;
  bladeLengthMeters: number;
  hiltLengthMeters: number;
  maxWidthMeters: number;
  vertexCount: number;
  triangleCount: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export type EffectiveHiltStyle = Exclude<HiltStyle, 'auto'>;

/**
 * Resolves the appropriate handle/shaft style for the weapon archetype when hiltStyle is 'auto'.
 * Ensures scythes & naginatas have continuous polearm shafts, twin-scythes have sleek combat rods,
 * double-blades have balanced twin-staffs, and swords have authentic oval tsuka hilts.
 */
export function resolveEffectiveHiltStyle(params: {
  archetype: BladeArchetype;
  hilt: Pick<HiltParams, 'hiltStyle'>;
}): EffectiveHiltStyle {
  if (params.hilt.hiltStyle && params.hilt.hiltStyle !== 'auto') {
    return params.hilt.hiltStyle;
  }
  if (params.archetype === 'scythe' || params.archetype === 'naginata') {
    return 'polearm_staff';
  }
  if (params.archetype === 'twin_scythe') {
    return 'combat_rod';
  }
  if (params.archetype === 'double_blade') {
    return 'twin_staff';
  }
  return 'katana_tsuka';
}

/**
 * Computes effective lower extension of a polearm staff below the wrapped grip center (0,0,0).
 */
export function getPolearmLowerTailLength(params: {
  archetype: BladeArchetype;
  hilt: Pick<HiltParams, 'length' | 'hiltStyle'>;
}): number {
  const style = resolveEffectiveHiltStyle(params);
  if (style === 'polearm_staff') {
    return Math.max(0.28, params.hilt.length * 0.72);
  }
  if (style === 'combat_rod') {
    return 0.09;
  }
  return 0;
}

/**
 * Exact Y coordinate of the bottom endcap/pommel anchor for chains, tassels, spikes, and orbs.
 */
export function getPommelAnchorY(params: {
  archetype: BladeArchetype;
  hilt: Pick<HiltParams, 'length' | 'hiltStyle'>;
}): number {
  const style = resolveEffectiveHiltStyle(params);
  const halfLen =
    style === 'twin_staff' ? Math.max(params.hilt.length, 0.44) * 0.5 : params.hilt.length * 0.5;
  const tail = getPolearmLowerTailLength(params);
  if (style === 'polearm_staff') {
    return -halfLen - tail - 0.045;
  }
  if (style === 'combat_rod') {
    return -halfLen - tail - 0.02;
  }
  return -halfLen - 0.022;
}

/**
 * Helper to compute the exact Y position where the blade/upper shaft starts above the hilt & guard.
 * Hilt grip center is strictly at y = 0.
 */
export function getBladeBaseY(
  hilt: HiltParams,
  guard: GuardParams,
  archetype: BladeArchetype = 'katana',
): number {
  const style = resolveEffectiveHiltStyle({ archetype, hilt });
  const halfLen = style === 'twin_staff' ? Math.max(hilt.length, 0.44) * 0.5 : hilt.length * 0.5;
  // Polearms & combat rods flow continuously out of the grip without a katana tsuba block at the grip
  if (style === 'polearm_staff' || style === 'combat_rod') {
    return halfLen;
  }
  const guardHeight = guard.shape === 'none' ? 0 : guard.thickness;
  return halfLen + guardHeight;
}

/** Deterministic PRNG (Mulberry32) so Unity C# & Three.js produce identical meshes from a seed */
export function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0 || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Compute deterministic edge chip indentation (0 = unchipped, positive = notch depth in meters)
 */
export function evaluateEdgeChip(
  t: number,
  chipDensity: number,
  chipDepth: number,
  bladeWidth: number,
  archetype: BladeArchetype,
  seed: number,
): number {
  if (t < 0.08 || t > 0.94) return 0;
  const effectiveDensity =
    archetype === 'jagged' ? clamp(chipDensity * 0.75 + 0.35, 0, 1) : chipDensity;
  const effectiveDepth =
    archetype === 'jagged' ? clamp(chipDepth * 0.75 + 0.25, 0, 1) : chipDepth;

  if (effectiveDensity <= 0.01 || effectiveDepth <= 0.01) return 0;

  const rng = createSeededRng(seed ^ 0x5f3759df);
  const notchCount = Math.max(2, Math.round(4 + effectiveDensity * 20));
  let maxNotch = 0;

  for (let i = 0; i < notchCount; i++) {
    const center = 0.1 + rng() * 0.8;
    const halfWidth = 0.008 + rng() * (archetype === 'jagged' ? 0.026 : 0.015);
    const strength = 0.45 + rng() * 0.55;
    const dist = Math.abs(t - center);
    if (dist < halfWidth) {
      const vShape = 1 - dist / halfWidth;
      const notch = vShape * strength * effectiveDepth * bladeWidth * 0.48;
      if (notch > maxNotch) maxNotch = notch;
    }
  }

  return Math.min(maxNotch, bladeWidth * 0.62);
}

interface CrossSectionFrame {
  origin: Vec3;
  edgeDir: Vec3;
  sideDir: Vec3;
  edgeExtent: number;
  spineExtent: number;
  halfThickness: number;
  ridgeOffset: number;
  spineThicknessRatio: number;
  vCoord: number;
}

/**
 * Computes right-handed sideDir = cross(tangent, edgeDir) in YZ plane -> (+1,0,0) or (-1,0,0).
 * Ensures loftBladeFromFrames ALWAYS generates outward-facing CCW triangles regardless of curve sweep or flip.
 */
function computeRightHandedSideDir(ty: number, tz: number, edgeDir: Vec3): Vec3 {
  const crossX = ty * edgeDir.z - tz * edgeDir.y;
  return { x: crossX >= 0 ? 1 : -1, y: 0, z: 0 };
}

/**
 * Builds a crisp faceted-ridge lofted BufferGeometry dataset from cross-section frames.
 */
function loftBladeFromFrames(frames: CrossSectionFrame[], capBase = true, capTip = false): MeshData {
  const numStations = frames.length;
  if (numStations < 2) {
    return emptyMeshData();
  }

  const profileU = [0.0, 0.46, 0.88, 1.0, 0.88, 0.46];
  const ringPoints: Vec3[][] = [];

  for (let i = 0; i < numStations; i++) {
    const f = frames[i];
    const ex = f.edgeDir.x;
    const ey = f.edgeDir.y;
    const ez = f.edgeDir.z;
    const sx = f.sideDir.x;
    const sy = f.sideDir.y;
    const sz = f.sideDir.z;

    const pt = (side: number, edge: number): Vec3 => ({
      x: f.origin.x + sx * side + ex * edge,
      y: f.origin.y + sy * side + ey * edge,
      z: f.origin.z + sz * side + ez * edge,
    });

    const ht = f.halfThickness;
    const spThick = ht * f.spineThicknessRatio;
    const spPeak = f.spineExtent + ht * 0.22;

    ringPoints.push([
      pt(0, f.edgeExtent),
      pt(ht, f.ridgeOffset),
      pt(spThick, -f.spineExtent),
      pt(0, -spPeak),
      pt(-spThick, -f.spineExtent),
      pt(-ht, f.ridgeOffset),
    ]);
  }

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let strip = 0; strip < 6; strip++) {
    const pA = strip;
    const pB = (strip + 1) % 6;
    const uA = profileU[pA];
    const uB = profileU[pB];
    const baseVertex = positions.length / 3;

    for (let i = 0; i < numStations; i++) {
      const vCoord = frames[i].vCoord;
      const vA = ringPoints[i][pA];
      const vB = ringPoints[i][pB];

      positions.push(vA.x, vA.y, vA.z);
      uvs.push(uA, vCoord);

      positions.push(vB.x, vB.y, vB.z);
      uvs.push(uB, vCoord);
    }

    for (let i = 0; i < numStations - 1; i++) {
      const a = baseVertex + i * 2;
      const b = baseVertex + i * 2 + 1;
      const c = baseVertex + (i + 1) * 2;
      const d = baseVertex + (i + 1) * 2 + 1;

      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  if (capBase) {
    const baseRing = ringPoints[0];
    const center = frames[0].origin;
    const capStart = positions.length / 3;
    positions.push(center.x, center.y, center.z);
    uvs.push(0.5, 0);
    for (let k = 0; k < 6; k++) {
      positions.push(baseRing[k].x, baseRing[k].y, baseRing[k].z);
      uvs.push(profileU[k], 0);
    }
    for (let k = 0; k < 6; k++) {
      const next = (k + 1) % 6;
      indices.push(capStart, capStart + 1 + next, capStart + 1 + k);
    }
  }

  if (capTip) {
    const tipRing = ringPoints[numStations - 1];
    const center = frames[numStations - 1].origin;
    const capStart = positions.length / 3;
    positions.push(center.x, center.y, center.z);
    uvs.push(0.5, 1);
    for (let k = 0; k < 6; k++) {
      positions.push(tipRing[k].x, tipRing[k].y, tipRing[k].z);
      uvs.push(profileU[k], 1);
    }
    for (let k = 0; k < 6; k++) {
      const next = (k + 1) % 6;
      indices.push(capStart, capStart + 1 + k, capStart + 1 + next);
    }
  }

  return finalizeMeshData(positions, uvs, indices);
}

/**
 * Helper: Lofts a curved crescent, prong, hook, or branch blade along an arbitrary 2D YZ curve
 * with guaranteed outward CCW normals.
 */
function buildCurvedPlanarBlade(options: {
  steps: number;
  samplePoint: (u: number) => { y: number; z: number };
  sampleProfile: (u: number) => {
    edgeExtent: number;
    spineExtent: number;
    halfThickness: number;
    ridgeOffset: number;
    spineThicknessRatio: number;
  };
  edgeSign: 1 | -1;
  capBase?: boolean;
}): MeshData {
  const { steps, samplePoint, sampleProfile, edgeSign, capBase = true } = options;
  const pts: Array<{ y: number; z: number }> = [];
  for (let i = 0; i <= steps; i++) {
    pts.push(samplePoint(i / steps));
  }

  const frames: CrossSectionFrame[] = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const pPrev = pts[Math.max(0, i - 1)];
    const pNext = pts[Math.min(steps, i + 1)];
    const dy = pNext.y - pPrev.y;
    const dz = pNext.z - pPrev.z;
    const len = Math.hypot(dy, dz) || 1;
    const ty = dy / len;
    const tz = dz / len;

    const edgeDir: Vec3 = {
      x: 0,
      y: -tz * edgeSign,
      z: ty * edgeSign,
    };
    const sideDir = computeRightHandedSideDir(ty, tz, edgeDir);
    const prof = sampleProfile(u);

    frames.push({
      origin: { x: 0, y: pts[i].y, z: pts[i].z },
      edgeDir,
      sideDir,
      edgeExtent: Math.max(0.0008, prof.edgeExtent),
      spineExtent: Math.max(0.0008, prof.spineExtent),
      halfThickness: Math.max(0.0007, prof.halfThickness),
      ridgeOffset: prof.ridgeOffset,
      spineThicknessRatio: prof.spineThicknessRatio,
      vCoord: u,
    });
  }

  return loftBladeFromFrames(frames, capBase, false);
}

/**
 * Helper: Tapered faceted polearm shaft / spear rod along Y with outward CCW winding & end caps.
 */
function buildTaperedShaftMeshData(
  yStart: number,
  yEnd: number,
  rxBottom: number,
  rzBottom: number,
  rxTop: number,
  rzTop: number,
  zCurveFn: (t: number) => number,
  rings = 16,
  radSegs = 12,
): MeshData {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    const y = lerp(yStart, yEnd, t);
    const rx = lerp(rxBottom, rxTop, t);
    const rz = lerp(rzBottom, rzTop, t);
    const zOff = zCurveFn(t);

    for (let j = 0; j <= radSegs; j++) {
      const u = j / radSegs;
      const theta = u * Math.PI * 2;
      positions.push(Math.cos(theta) * rx, y, zOff + Math.sin(theta) * rz);
      uvs.push(0.86, t);
    }
  }

  const stride = radSegs + 1;
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < radSegs; j++) {
      const a = i * stride + j;
      const b = a + 1;
      const c = (i + 1) * stride + j;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  // Top cap
  const topCenter = positions.length / 3;
  const topZ = zCurveFn(1);
  positions.push(0, yEnd, topZ);
  uvs.push(0.86, 1);
  for (let j = 0; j < radSegs; j++) {
    const theta = (j / radSegs) * Math.PI * 2;
    positions.push(Math.cos(theta) * rxTop, yEnd, topZ + Math.sin(theta) * rzTop);
    uvs.push(0.86, 1);
  }
  for (let j = 0; j < radSegs; j++) {
    const next = (j + 1) % radSegs;
    indices.push(topCenter, topCenter + 1 + next, topCenter + 1 + j);
  }

  // Bottom cap
  const botCenter = positions.length / 3;
  const botZ = zCurveFn(0);
  positions.push(0, yStart, botZ);
  uvs.push(0.86, 0);
  for (let j = 0; j < radSegs; j++) {
    const theta = (j / radSegs) * Math.PI * 2;
    positions.push(Math.cos(theta) * rxBottom, yStart, botZ + Math.sin(theta) * rzBottom);
    uvs.push(0.86, 0);
  }
  for (let j = 0; j < radSegs; j++) {
    const next = (j + 1) % radSegs;
    indices.push(botCenter, botCenter + 1 + j, botCenter + 1 + next);
  }

  return finalizeMeshData(positions, uvs, indices);
}

/**
 * Helper: Faceted crystal/spirit sphere with outward CCW winding (for weighted_orb pommel).
 */
function buildFacetedSphereMeshData(
  center: Vec3,
  radius: number,
  stacks = 8,
  slices = 12,
): MeshData {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= stacks; i++) {
    const v = i / stacks;
    const phi = v * Math.PI;
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);

    for (let j = 0; j <= slices; j++) {
      const u = j / slices;
      const theta = u * Math.PI * 2;
      const x = center.x + radius * sinPhi * Math.cos(theta);
      const y = center.y + radius * cosPhi;
      const z = center.z + radius * sinPhi * Math.sin(theta);
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  const stride = slices + 1;
  for (let i = 0; i < stacks; i++) {
    for (let j = 0; j < slices; j++) {
      const a = i * stride + j;
      const b = a + 1;
      const c = (i + 1) * stride + j;
      const d = c + 1;
      if (i > 0) indices.push(a, b, c);
      if (i < stacks - 1) indices.push(b, d, c);
    }
  }

  return finalizeMeshData(positions, uvs, indices);
}

/**
 * Helper: Builds a thin 3D rectangular Ofuda spirit talisman card with upright [0..1] UVs on both sides.
 */
function buildOfudaCardMeshData(
  topAnchor: Vec3,
  width: number,
  height: number,
  thickness: number,
  yawY: number,
  tiltZ: number,
): MeshData {
  const hw = width * 0.5;
  const ht = thickness * 0.5;
  const cy = Math.cos(yawY);
  const sy = Math.sin(yawY);
  const cz = Math.cos(tiltZ);
  const sz = Math.sin(tiltZ);

  const transform = (lx: number, ly: number, lz: number): Vec3 => {
    const x1 = lx * cz - ly * sz;
    const y1 = lx * sz + ly * cz;
    const z1 = lz;
    return {
      x: topAnchor.x + (x1 * cy + z1 * sy),
      y: topAnchor.y + y1,
      z: topAnchor.z + (-x1 * sy + z1 * cy),
    };
  };

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const pushFace = (
    p0: Vec3,
    p1: Vec3,
    p2: Vec3,
    p3: Vec3,
    uv0: [number, number],
    uv1: [number, number],
    uv2: [number, number],
    uv3: [number, number],
  ) => {
    const base = positions.length / 3;
    positions.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z, p3.x, p3.y, p3.z);
    uvs.push(uv0[0], uv0[1], uv1[0], uv1[1], uv2[0], uv2[1], uv3[0], uv3[1]);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };

  const fTL = transform(ht, 0, -hw);
  const fTR = transform(ht, 0, hw);
  const fBR = transform(ht, -height, hw);
  const fBL = transform(ht, -height, -hw);
  pushFace(fTL, fTR, fBR, fBL, [0, 1], [1, 1], [1, 0], [0, 0]);

  const bTL = transform(-ht, 0, hw);
  const bTR = transform(-ht, 0, -hw);
  const bBR = transform(-ht, -height, -hw);
  const bBL = transform(-ht, -height, hw);
  pushFace(bTL, bTR, bBR, bBL, [0, 1], [1, 1], [1, 0], [0, 0]);

  pushFace(bTR, bTL, fTR, fTL, [0, 1], [1, 1], [1, 1], [0, 1]);
  pushFace(fBL, fBR, bBL, bBR, [0, 0], [1, 0], [1, 0], [0, 0]);
  pushFace(fTR, bTL, bBL, fBR, [1, 1], [1, 1], [1, 0], [1, 0]);
  pushFace(bTR, fTL, fBL, bBR, [0, 1], [0, 1], [0, 0], [0, 0]);

  return finalizeMeshData(positions, uvs, indices);
}

function finalizeMeshData(
  positionsArr: number[],
  uvsArr: number[],
  indicesArr: number[],
): MeshData {
  const positions = new Float32Array(positionsArr);
  const uvs = new Float32Array(uvsArr);
  const indices = new Uint32Array(indicesArr);
  const normals = computeVertexNormals(positions, indices);
  return { positions, normals, uvs, indices };
}

export function emptyMeshData(): MeshData {
  return {
    positions: new Float32Array(0),
    normals: new Float32Array(0),
    uvs: new Float32Array(0),
    indices: new Uint32Array(0),
  };
}

/**
 * Pure vertex normal calculation (area-weighted per-vertex normals).
 */
export function computeVertexNormals(
  positions: Float32Array,
  indices: Uint32Array,
): Float32Array {
  const normals = new Float32Array(positions.length);

  for (let i = 0; i < indices.length; i += 3) {
    const i0 = indices[i] * 3;
    const i1 = indices[i + 1] * 3;
    const i2 = indices[i + 2] * 3;

    const ax = positions[i0];
    const ay = positions[i0 + 1];
    const az = positions[i0 + 2];

    const bx = positions[i1];
    const by = positions[i1 + 1];
    const bz = positions[i1 + 2];

    const cx = positions[i2];
    const cy = positions[i2 + 1];
    const cz = positions[i2 + 2];

    const abx = bx - ax;
    const aby = by - ay;
    const abz = bz - az;

    const acx = cx - ax;
    const acy = cy - ay;
    const acz = cz - az;

    const nx = aby * acz - abz * acy;
    const ny = abz * acx - abx * acz;
    const nz = abx * acy - aby * acx;

    normals[i0] += nx;
    normals[i0 + 1] += ny;
    normals[i0 + 2] += nz;

    normals[i1] += nx;
    normals[i1 + 1] += ny;
    normals[i1 + 2] += nz;

    normals[i2] += nx;
    normals[i2 + 1] += ny;
    normals[i2 + 2] += nz;
  }

  for (let i = 0; i < normals.length; i += 3) {
    const nx = normals[i];
    const ny = normals[i + 1];
    const nz = normals[i + 2];
    const len = Math.hypot(nx, ny, nz);
    if (len > 1e-8) {
      normals[i] = nx / len;
      normals[i + 1] = ny / len;
      normals[i + 2] = nz / len;
    } else {
      normals[i] = 1;
      normals[i + 1] = 0;
      normals[i + 2] = 0;
    }
  }

  return normals;
}

export function mergeMeshData(parts: MeshData[]): MeshData {
  const valid = parts.filter((p) => p.positions.length > 0 && p.indices.length > 0);
  if (valid.length === 0) return emptyMeshData();
  if (valid.length === 1) return valid[0];

  let totalPos = 0;
  let totalUv = 0;
  let totalIdx = 0;
  for (const p of valid) {
    totalPos += p.positions.length;
    totalUv += p.uvs.length;
    totalIdx += p.indices.length;
  }

  const positions = new Float32Array(totalPos);
  const normals = new Float32Array(totalPos);
  const uvs = new Float32Array(totalUv);
  const indices = new Uint32Array(totalIdx);

  let posOff = 0;
  let uvOff = 0;
  let idxOff = 0;
  let vertOffset = 0;

  for (const p of valid) {
    positions.set(p.positions, posOff);
    normals.set(p.normals, posOff);
    uvs.set(p.uvs, uvOff);
    for (let i = 0; i < p.indices.length; i++) {
      indices[idxOff + i] = p.indices[i] + vertOffset;
    }
    posOff += p.positions.length;
    uvOff += p.uvs.length;
    idxOff += p.indices.length;
    vertOffset += p.positions.length / 3;
  }

  return { positions, normals, uvs, indices };
}

/**
 * Builds the Hooked Blade (Wabisuke-style) with full control over bend height, arm length,
 * sweep angle, hook width, and hook silhouette shape ('straight' | 'curved' | 'hooked' | 'barbed').
 */
function buildHookedBladeMeshData(params: ResolvedWeaponParams, baseY: number): MeshData {
  const { blade, surface, seed } = params;
  const shape = blade.secondaryShape ?? 'straight';
  const bendFrac = clamp(blade.secondaryPosition ?? 0.64, 0.3, 0.85);
  const hookReachFrac = clamp(blade.secondaryLength ?? 0.42, 0.16, 0.78);
  const angleRad = ((blade.secondaryAngle ?? 0) * Math.PI) / 180;
  const hookWScale = clamp(blade.secondaryWidth ?? 1.05, 0.4, 1.7);

  const totalLen = blade.length;
  const seg1Len = totalLen * bendFrac;
  const seg2Len = totalLen * hookReachFrac * 0.58;
  const seg3Len = totalLen * hookReachFrac * 0.44;
  const w = blade.width;
  const ht = blade.thickness * 0.5;
  const asym = blade.asymmetry;
  const spineRatio = lerp(0.5, 0.28, asym);
  const edgeRatio = 1 - spineRatio;

  // Smooth curved sickle-hook or deep recurve hook via parametric curve
  if (shape === 'curved' || shape === 'hooked') {
    const shaftMesh = buildCurvedPlanarBlade({
      steps: 24,
      edgeSign: 1,
      samplePoint: (u) => ({
        y: baseY + u * seg1Len,
        z: -blade.curvature * 0.35 * u * u,
      }),
      sampleProfile: (u) => {
        const widthHere = w * lerp(0.86, 1.04 * hookWScale, u);
        const chip = evaluateEdgeChip(u * bendFrac, surface.chipDensity, surface.chipDepth, widthHere, 'hooked', seed);
        return {
          edgeExtent: Math.max(0.003, widthHere * edgeRatio - chip),
          spineExtent: widthHere * spineRatio,
          halfThickness: ht * lerp(1.0, 0.9, u),
          ridgeOffset: widthHere * lerp(0, -0.14, asym),
          spineThicknessRatio: lerp(0.2, 0.72, asym),
        };
      },
    });

    const startY = baseY + seg1Len;
    const startZ = -blade.curvature * 0.35;
    const radiusZ = seg2Len * 1.15;
    const radiusY = seg3Len * (shape === 'hooked' ? 1.35 : 0.95);
    const maxArc = (shape === 'hooked' ? Math.PI * 1.18 : Math.PI * 0.88) + angleRad * 0.65;

    const hookArc = buildCurvedPlanarBlade({
      steps: 32,
      edgeSign: 1,
      capBase: false,
      samplePoint: (u) => {
        // Arc starts tangent to +Y at u=0 and sweeps cleanly over +Z and downward (-Y)
        const theta = u * maxArc;
        const y = startY + Math.sin(theta) * radiusY * 0.52 - (1 - Math.cos(theta)) * Math.sin(angleRad) * radiusZ * 0.28;
        const z = startZ + (1 - Math.cos(theta)) * radiusZ * 0.78;
        return { y, z };
      },
      sampleProfile: (u) => {
        const tipStart = clamp(1 - blade.tipTaper * 1.35, 0.45, 0.92);
        const tipCollapse = u > tipStart ? smoothstep(tipStart, 1, u) : 0;
        const widthHere = w * hookWScale * lerp(1.04, 1.16, Math.sin(u * Math.PI * 0.65)) * (1 - tipCollapse * 0.95);
        const chip = evaluateEdgeChip(
          bendFrac + u * (1 - bendFrac),
          surface.chipDensity,
          surface.chipDepth,
          widthHere,
          'hooked',
          seed,
        );
        return {
          edgeExtent: Math.max(0.001, widthHere * edgeRatio - chip * (1 - tipCollapse)),
          spineExtent: Math.max(0.001, widthHere * spineRatio),
          halfThickness: Math.max(0.0008, ht * 0.88 * (1 - tipCollapse * 0.88)),
          ridgeOffset: widthHere * lerp(0, -0.14, asym),
          spineThicknessRatio: lerp(0.2, 0.72, asym),
        };
      },
    });

    return mergeMeshData([shaftMesh, hookArc]);
  }

  // Squared 90-deg Wabisuke ('straight') or flared executioner cleaver-hook ('barbed')
  const frames: CrossSectionFrame[] = [];
  const steps1 = 22;
  for (let i = 0; i <= steps1; i++) {
    const u = i / steps1;
    const t = u * bendFrac;
    const y = baseY + u * seg1Len;
    const zCurve = -blade.curvature * 0.35 * u * u;
    const widthHere = w * lerp(0.86, 1.05 * hookWScale, u);
    const chip = evaluateEdgeChip(t, surface.chipDensity, surface.chipDepth, widthHere, 'hooked', seed);
    const isCorner = i === steps1;

    const edgeDir: Vec3 = isCorner
      ? { x: 0, y: -Math.SQRT1_2, z: Math.SQRT1_2 }
      : { x: 0, y: 0, z: 1 };
    const miterScale = isCorner ? Math.SQRT2 : 1;

    frames.push({
      origin: { x: 0, y, z: zCurve },
      edgeDir,
      sideDir: { x: 1, y: 0, z: 0 },
      edgeExtent: Math.max(0.004, (widthHere * edgeRatio - chip) * miterScale),
      spineExtent: widthHere * spineRatio * miterScale,
      halfThickness: ht * lerp(1.0, 0.9, u),
      ridgeOffset: widthHere * lerp(0.0, -0.14, asym) * miterScale,
      spineThicknessRatio: lerp(0.2, 0.72, asym),
      vCoord: t,
    });
  }

  const corner1Y = baseY + seg1Len;
  const corner1Z = -blade.curvature * 0.35;
  const armCos = Math.cos(angleRad);
  const armSin = Math.sin(angleRad);
  // Arm vector: (dy = -armSin, dz = armCos) so angle=0 is pure +Z, positive tilts downward
  const steps2 = 12;
  for (let i = 1; i <= steps2; i++) {
    const u = i / steps2;
    const t = bendFrac + u * (1 - bendFrac) * 0.55;
    const y = corner1Y - armSin * u * seg2Len;
    const z = corner1Z + armCos * u * seg2Len;
    const barbFlare = shape === 'barbed' ? 1.0 + 0.34 * Math.sin(u * Math.PI) : 1.0;
    const widthHere = w * hookWScale * lerp(1.05, 1.14, u) * barbFlare;
    const chip = evaluateEdgeChip(t, surface.chipDensity, surface.chipDepth, widthHere, 'hooked', seed);
    const isCorner = i === steps2;

    const edgeDir: Vec3 = isCorner
      ? { x: 0, y: -Math.SQRT1_2, z: -Math.SQRT1_2 }
      : { x: 0, y: -armCos, z: -armSin };
    const miterScale = isCorner ? Math.SQRT2 : 1;

    frames.push({
      origin: { x: 0, y, z },
      edgeDir,
      sideDir: { x: 1, y: 0, z: 0 },
      edgeExtent: Math.max(0.004, (widthHere * edgeRatio - chip) * miterScale),
      spineExtent: widthHere * spineRatio * miterScale,
      halfThickness: ht * 0.88,
      ridgeOffset: widthHere * lerp(0.0, -0.14, asym) * miterScale,
      spineThicknessRatio: lerp(0.2, 0.72, asym),
      vCoord: t,
    });
  }

  const corner2Y = corner1Y - armSin * seg2Len;
  const corner2Z = corner1Z + armCos * seg2Len;

  const steps3 = 10;
  for (let i = 1; i <= steps3; i++) {
    const u = i / steps3;
    const t = bendFrac + (1 - bendFrac) * (0.55 + u * 0.45);
    const y = corner2Y - armCos * u * seg3Len;
    const z = corner2Z - armSin * u * seg3Len;
    const tipCollapse = u > 1 - blade.tipTaper * 1.4 ? smoothstep(1 - blade.tipTaper * 1.4, 1, u) : 0;
    const widthHere = w * hookWScale * lerp(1.12, 0.08, tipCollapse);
    const chip = evaluateEdgeChip(t, surface.chipDensity, surface.chipDepth, widthHere, 'hooked', seed);

    frames.push({
      origin: { x: 0, y, z },
      edgeDir: { x: 0, y: armSin, z: -armCos },
      sideDir: { x: 1, y: 0, z: 0 },
      edgeExtent: Math.max(0.001, widthHere * edgeRatio - chip * (1 - tipCollapse)),
      spineExtent: Math.max(0.001, widthHere * spineRatio),
      halfThickness: Math.max(0.0008, ht * 0.86 * (1 - tipCollapse * 0.88)),
      ridgeOffset: widthHere * lerp(0.0, -0.14, asym),
      spineThicknessRatio: lerp(0.2, 0.72, asym),
      vCoord: t,
    });
  }

  const mainHook = loftBladeFromFrames(frames, true);

  if (shape === 'barbed') {
    // Bold dorsal executioner beak spike jutting off corner1 along +Y/-Z
    const beakLen = seg2Len * 0.65;
    const dorsalBeak = buildCurvedPlanarBlade({
      steps: 10,
      edgeSign: 1,
      samplePoint: (u) => ({
        y: corner1Y + u * beakLen * 0.78,
        z: corner1Z - u * beakLen * 0.35,
      }),
      sampleProfile: (u) => {
        const bw = w * hookWScale * 0.65 * (1 - Math.pow(u, 1.15) * 0.96);
        return {
          edgeExtent: bw * 0.55,
          spineExtent: bw * 0.45,
          halfThickness: ht * 0.72 * (1 - u * 0.85),
          ridgeOffset: 0,
          spineThicknessRatio: 0.4,
        };
      },
    });
    return mergeMeshData([mainHook, dorsalBeak]);
  }

  return mainHook;
}

/**
 * Builds standard / cleaver / jagged / nodachi / scimitar / branched primary blade frames.
 */
function buildStandardBladeFrames(
  params: ResolvedWeaponParams,
  baseY: number,
  options?: {
    zOffsetFn?: (t: number) => number;
    widthScaleFn?: (t: number) => number;
    flipEdge?: boolean;
    flipY?: boolean;
    lengthOverride?: number;
  },
): CrossSectionFrame[] {
  const { blade, surface, archetype, seed } = params;
  const steps = archetype === 'scimitar' ? 64 : 48;
  const frames: CrossSectionFrame[] = [];
  const edgeSign = options?.flipEdge ? -1 : 1;
  const ySign = options?.flipY ? -1 : 1;
  const activeLen = options?.lengthOverride ?? blade.length;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = baseY + ySign * t * activeLen;

    let z = -blade.curvature * Math.pow(t, 1.85) * edgeSign;
    if (archetype === 'cleaver') {
      z = (-blade.curvature * Math.pow(t, 1.5) + Math.sin(t * Math.PI) * 0.012) * edgeSign;
    } else if (archetype === 'scimitar') {
      z = -blade.curvature * Math.pow(t, 1.65) * 1.25 * edgeSign;
    }
    if (options?.zOffsetFn) {
      z += options.zOffsetFn(t);
    }

    let widthFactor = 1.0;
    let spineBias = lerp(0.5, 0.24, blade.asymmetry);
    let spineBiteCut = 0;

    if (archetype === 'katana' || archetype === 'nodachi' || archetype === 'double_blade') {
      widthFactor = lerp(1.0, 0.74, t);
    } else if (archetype === 'branched') {
      widthFactor = t < 0.08 ? lerp(0.85, 1.05, smoothstep(0, 0.08, t)) : lerp(1.04, 0.76, t);
    } else if (archetype === 'cleaver') {
      if (t < 0.07) {
        widthFactor = lerp(0.32, 1.02, smoothstep(0, 0.07, t));
      } else {
        widthFactor = lerp(1.02, 1.12, smoothstep(0.07, 0.72, t));
      }
      spineBias = lerp(0.42, 0.16, blade.asymmetry);
    } else if (archetype === 'scimitar') {
      if (t < 0.06) {
        widthFactor = lerp(0.45, 1.08, smoothstep(0, 0.06, t));
      } else if (t < 0.14) {
        widthFactor = lerp(1.08, 0.76, Math.sin(((t - 0.06) / 0.08) * Math.PI));
      } else {
        widthFactor = lerp(0.84, 1.24, smoothstep(0.14, 0.66, t));
      }
      spineBias = 0.52;

      const notchCenter = clamp(blade.secondaryPosition ?? 0.73, 0.35, 0.85);
      const notchHalf = 0.062;
      const dist = Math.abs(t - notchCenter);
      if (dist < notchHalf) {
        const uN = dist / notchHalf;
        spineBiteCut = Math.sqrt(Math.max(0, 1 - uN * uN)) * 0.72;
      } else if (dist < notchHalf * 1.45) {
        const hornU = 1 - (dist - notchHalf) / (notchHalf * 0.45);
        spineBiteCut = -0.14 * hornU;
      }
    } else if (archetype === 'jagged') {
      widthFactor = lerp(0.84, 1.15, smoothstep(0, 0.62, t));
      spineBias = lerp(0.45, 0.2, blade.asymmetry);
    }

    if (options?.widthScaleFn) {
      widthFactor *= options.widthScaleFn(t);
    }

    const tipStart = clamp(1 - blade.tipTaper, 0.35, 0.96);
    let tipCollapse = 0;
    let tipShiftZ = 0;
    if (t > tipStart) {
      const uTip = (t - tipStart) / (1 - tipStart);
      if (archetype === 'cleaver') {
        tipCollapse = Math.pow(uTip, 1.05);
        tipShiftZ = blade.width * widthFactor * 0.42 * uTip * edgeSign;
      } else if (archetype === 'scimitar') {
        tipCollapse = Math.pow(uTip, 1.15);
        tipShiftZ = -blade.width * widthFactor * 0.44 * Math.pow(uTip, 1.2) * edgeSign;
      } else {
        tipCollapse = Math.pow(uTip, 1.55);
        tipShiftZ = -blade.width * widthFactor * 0.24 * Math.pow(uTip, 1.4) * edgeSign * blade.asymmetry;
      }
    }

    const rawWidth = blade.width * widthFactor;
    const activeWidth = rawWidth * (1 - tipCollapse * 0.985);
    const chip = evaluateEdgeChip(t, surface.chipDensity, surface.chipDepth, activeWidth, archetype, seed);

    const curveMult = archetype === 'scimitar' ? 1.25 : 1.0;
    const dzdt = -blade.curvature * curveMult * 1.85 * Math.pow(Math.max(t, 1e-4), 0.85) * edgeSign;
    const dydt = ySign * activeLen;
    const tanLen = Math.hypot(dydt, dzdt) || 1;
    const ty = dydt / tanLen;
    const tz = dzdt / tanLen;

    const edgeDir: Vec3 = {
      x: 0,
      y: -tz * edgeSign * ySign,
      z: ty * edgeSign * ySign,
    };
    const sideDir = computeRightHandedSideDir(ty, tz, edgeDir);

    const edgeExtent = Math.max(0.0008, activeWidth * (1 - spineBias) - chip * (1 - tipCollapse));
    const baseSpine = activeWidth * spineBias;
    const spineExtent = Math.max(0.001, baseSpine * (1 - spineBiteCut * (1 - tipCollapse)));
    const halfThick = Math.max(
      0.0007,
      blade.thickness * 0.5 * lerp(1.0, 0.65, t) * (1 - tipCollapse * 0.9),
    );
    const ridgeOffset =
      archetype === 'scimitar'
        ? activeWidth * 0.08
        : activeWidth * lerp(0.0, -0.18, blade.asymmetry);

    frames.push({
      origin: { x: 0, y, z: z + tipShiftZ },
      edgeDir,
      sideDir,
      edgeExtent,
      spineExtent,
      halfThickness: halfThick,
      ridgeOffset,
      spineThicknessRatio: lerp(0.18, 0.72, blade.asymmetry),
      vCoord: t,
    });
  }

  return frames;
}

/**
 * Builds Perfectly Centered Twin-Pronged Spear with full control over split height,
 * prong length, prong spread angle, prong width, and prong silhouette shape!
 */
function buildTwinProngMeshData(params: ResolvedWeaponParams, baseY: number): MeshData {
  const { blade, surface, seed } = params;
  const splitFrac = clamp(blade.secondaryPosition ?? 0.24, 0.12, 0.72);
  const prongLenFrac = clamp(blade.secondaryLength ?? 0.76, 0.25, 0.95);
  const spreadDeg = clamp(blade.secondaryAngle ?? 24, -15, 65);
  const prongWScale = clamp(blade.secondaryWidth ?? 0.92, 0.4, 1.6);
  const shape = blade.secondaryShape ?? 'curved';

  const stemLen = blade.length * splitFrac;
  const splitY = baseY + stemLen;
  const prongLen = blade.length * prongLenFrac;
  const w = blade.width;
  const ht = blade.thickness * 0.5;

  // 1. Dead-center symmetrical lower stem (z = 0 strictly, zero asymmetry drift!)
  const stemMesh = buildCurvedPlanarBlade({
    steps: 18,
    edgeSign: 1,
    samplePoint: (u) => ({
      y: baseY + u * stemLen,
      z: 0,
    }),
    sampleProfile: (u) => {
      // Smoothly widens into a Y-fork shoulder right at splitY
      const flare = lerp(0.68, 1.18, smoothstep(0, 1, u));
      const halfW = w * 0.5 * flare;
      return {
        edgeExtent: halfW,
        spineExtent: halfW,
        halfThickness: ht * lerp(1.0, 0.96, u),
        ridgeOffset: 0,
        spineThicknessRatio: 0.22,
      };
    },
  });

  // 2. Sculpted symmetrical Y-fork bridge collar right at splitY so both prongs merge organically
  const forkCollarContour: Array<{ x: number; z: number }> = [];
  const collarRx = ht * 1.25;
  const collarRz = w * 0.62;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    forkCollarContour.push({
      x: Math.cos(a) * collarRx,
      z: Math.sin(a) * collarRz,
    });
  }
  const forkCollar = extrudeBeveledPolygonXZ(forkCollarContour, splitY - 0.008, 0.036, 0.008);

  // 3. Two mirror-symmetrical prongs starting seamlessly inside the centered stem shoulders!
  const baseShoulderZ = w * 0.24;
  const maxSpread = baseShoulderZ + w * (0.48 + ((spreadDeg + 15) / 80) * 1.45);
  const prongBaseW = w * 0.5 * prongWScale;

  const buildProng = (dirZ: 1 | -1): MeshData =>
    buildCurvedPlanarBlade({
      steps: 38,
      edgeSign: dirZ, // Outer cutting edge faces outward on each tine!
      samplePoint: (u) => {
        const y = splitY - 0.016 + u * (prongLen + 0.016);
        let zOut = 0;

        if (shape === 'straight') {
          // Crisp V-shoulder widen to parallel tuning-fork tines
          zOut = lerp(baseShoulderZ, maxSpread, smoothstep(0, 0.26, u));
        } else if (shape === 'curved') {
          // Graceful symmetrical crescent lyre-bow curving wide then sweeping subtly inward
          const bow = Math.sin(Math.min(1, u * 1.12) * Math.PI * 0.72);
          zOut = baseShoulderZ + (maxSpread - baseShoulderZ) * bow;
        } else if (shape === 'hooked') {
          // Wide caliper pincers that hook sharply inward near the tips
          const bow = Math.sin(u * Math.PI * 0.85);
          const pinch = u > 0.68 ? smoothstep(0.68, 1, u) * (maxSpread - baseShoulderZ) * 0.72 : 0;
          zOut = Math.max(baseShoulderZ * 0.5, baseShoulderZ + (maxSpread - baseShoulderZ) * bow * 1.15 - pinch);
        } else {
          // 'barbed': aggressive outward-sweeping dragon fork flaring wide toward upper barbs
          zOut = baseShoulderZ + (maxSpread - baseShoulderZ) * Math.pow(u, 0.75) * 1.12;
        }

        return { y, z: dirZ * zOut };
      },
      sampleProfile: (u) => {
        const tipStart = clamp(1 - blade.tipTaper * 1.15, 0.42, 0.92);
        const tipCollapse = u > tipStart ? Math.pow((u - tipStart) / (1 - tipStart), 1.45) : 0;
        const barbSpike =
          shape === 'barbed' && u > 0.44 && u < 0.64
            ? 1.0 + 0.55 * Math.sin(((u - 0.44) / 0.2) * Math.PI)
            : 1.0;
        const activeW = prongBaseW * lerp(0.95, 0.84, u) * barbSpike * (1 - tipCollapse * 0.97);
        const chip = evaluateEdgeChip(
          u,
          surface.chipDensity,
          surface.chipDepth,
          activeW,
          'twin_prong',
          seed ^ (dirZ > 0 ? 0x11 : 0x22),
        );
        return {
          edgeExtent: Math.max(0.001, activeW * 0.62 - chip * (1 - tipCollapse)),
          spineExtent: Math.max(0.001, activeW * 0.38),
          halfThickness: ht * 0.9 * lerp(1.0, 0.62, u) * (1 - tipCollapse * 0.88),
          ridgeOffset: -activeW * 0.05,
          spineThicknessRatio: 0.38,
        };
      },
    });

  return mergeMeshData([stemMesh, forkCollar, buildProng(1), buildProng(-1)]);
}

/**
 * Builds Forked Branch Blade (Sogyo no Kotowari) with full control over branch height,
 * branch length, branch angle (-65° upward .. +65° downward), branch width, and shape!
 */
function buildBranchedBladeMeshData(params: ResolvedWeaponParams, baseY: number): MeshData {
  const { blade, surface, seed } = params;
  const mainFrames = buildStandardBladeFrames(params, baseY);
  const mainBlade = loftBladeFromFrames(mainFrames, true);

  const branchT = clamp(blade.secondaryPosition ?? 0.52, 0.16, 0.84);
  const branchLen = blade.length * clamp(blade.secondaryLength ?? 0.44, 0.16, 0.88);
  const pitchRad = ((blade.secondaryAngle ?? 55) * Math.PI) / 180;
  const branchWScale = clamp(blade.secondaryWidth ?? 0.85, 0.35, 1.65);
  const shape = blade.secondaryShape ?? 'straight';

  const startY = baseY + blade.length * branchT;
  const startZ = -blade.curvature * Math.pow(branchT, 1.85) - blade.width * 0.16;

  // Smooth continuous branch direction: -65° points UP-back, 0° horizontal back, +55° DOWN-back (Sogyo)
  const dirY = -Math.sin(pitchRad);
  const dirZ = -Math.cos(pitchRad);

  const branchMesh = buildCurvedPlanarBlade({
    steps: 28,
    edgeSign: pitchRad >= 0 ? -1 : 1,
    samplePoint: (u) => {
      let y = startY + dirY * branchLen * u;
      let z = startZ + dirZ * branchLen * u;

      if (shape === 'curved') {
        // Sweeping crescent fang curving gently along its arc
        const perpY = -dirZ;
        const perpZ = dirY;
        const bow = Math.sin(u * Math.PI) * branchLen * 0.14;
        y += perpY * bow;
        z += perpZ * bow;
      } else if (shape === 'hooked') {
        // Sharp right-angle catch-hook turning inward at u > 0.62
        if (u > 0.62) {
          const hu = (u - 0.62) / 0.38;
          y = startY + dirY * branchLen * 0.62 + (pitchRad >= 0 ? -1 : 1) * branchLen * 0.36 * hu;
          z = startZ + dirZ * branchLen * 0.62 + branchLen * 0.22 * hu;
        }
      } else {
        z -= Math.sin(u * Math.PI) * 0.01;
      }

      return { y, z };
    },
    sampleProfile: (u) => {
      const tipCollapse = u > 0.62 ? Math.pow((u - 0.62) / 0.38, 1.35) : 0;
      const barbMod =
        shape === 'barbed'
          ? 1.0 + 0.35 * Math.abs(Math.sin(u * Math.PI * 3.0))
          : 1.0;
      const activeW =
        blade.width * 0.82 * branchWScale * lerp(1.0, 0.72, u) * barbMod * (1 - tipCollapse * 0.97);
      const chip = evaluateEdgeChip(u, surface.chipDensity, surface.chipDepth, activeW, 'branched', seed ^ 0x99);
      return {
        edgeExtent: Math.max(0.001, activeW * 0.64 - chip * (1 - tipCollapse)),
        spineExtent: Math.max(0.001, activeW * 0.36),
        halfThickness: blade.thickness * 0.45 * (1 - tipCollapse * 0.85),
        ridgeOffset: -activeW * 0.06,
        spineThicknessRatio: 0.65,
      };
    },
  });

  return mergeMeshData([mainBlade, branchMesh]);
}

/**
 * Builds Reaper Scythe with a continuous polearm shaft matching the polearm handle radius,
 * plus full secondary controls over head height, blade reach, sweep angle, width, and silhouette shape!
 */
function buildScytheMeshData(params: ResolvedWeaponParams, baseY: number): MeshData {
  const { blade, surface, seed } = params;
  const style = resolveEffectiveHiltStyle(params);
  const hubFrac = clamp(blade.secondaryPosition ?? 0.82, 0.45, 0.9);
  const reachFrac = clamp(blade.secondaryLength ?? 0.58, 0.24, 0.9);
  const sweepDeg = clamp(blade.secondaryAngle ?? 24, -20, 65);
  const headWScale = clamp(blade.secondaryWidth ?? 1.0, 0.4, 1.65);
  const shape = blade.secondaryShape ?? 'curved';

  const shaftLen = blade.length * Math.max(0.84, hubFrac + 0.04);
  const shaftTopY = baseY + shaftLen;
  // Match polearm handle radius seamlessly!
  const rShaft = style === 'polearm_staff' ? 0.0175 : clamp(blade.thickness * 0.92, 0.014, 0.021);
  const shaftCurve = (t: number) => -blade.curvature * 0.14 * Math.pow(t, 1.7);

  // 1. Seamless upper polearm shaft (same continuous diameter as polearm handle!)
  const shaft = buildTaperedShaftMeshData(
    baseY - 0.006,
    shaftTopY,
    rShaft,
    rShaft,
    rShaft * 1.04,
    rShaft * 1.15,
    shaftCurve,
    18,
    12,
  );

  // 2. Sculpted forged blade-head collar hub
  const hubY = baseY + blade.length * hubFrac;
  const hubT = clamp((hubY - baseY) / shaftLen, 0, 1);
  const hubZ = shaftCurve(hubT);
  const collarContour: Array<{ x: number; z: number }> = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    collarContour.push({
      x: Math.cos(a) * rShaft * 1.5,
      z: hubZ + Math.sin(a) * rShaft * 1.95,
    });
  }
  const hubCollar = extrudeBeveledPolygonXZ(collarContour, hubY, 0.072, 0.012);

  // 3. Top piercing spear finial above the collar
  const finialLen = blade.length * 0.18;
  const finialMesh = buildCurvedPlanarBlade({
    steps: 14,
    edgeSign: 1,
    samplePoint: (u) => ({
      y: shaftTopY - 0.02 + u * finialLen,
      z: shaftCurve(1) - u * 0.014,
    }),
    sampleProfile: (u) => {
      const w = blade.width * 0.34 * (1 - Math.pow(u, 1.35) * 0.96);
      return {
        edgeExtent: w * 0.55,
        spineExtent: w * 0.45,
        halfThickness: blade.thickness * 0.48 * (1 - u * 0.85),
        ridgeOffset: 0,
        spineThicknessRatio: 0.25,
      };
    },
  });

  // 4. Sweeping crescent scythe blade
  const reachZ = blade.length * reachFrac;
  const dropY = blade.length * (0.24 + ((sweepDeg + 20) / 85) * 0.42) + blade.curvature * 0.35;

  const mainCrescent = buildCurvedPlanarBlade({
    steps: 46,
    edgeSign: -1,
    samplePoint: (u) => {
      let z = hubZ + reachZ * Math.sin(u * Math.PI * 0.56);
      let y = hubY + blade.width * 0.3 * Math.sin(u * Math.PI * 0.85) - dropY * Math.pow(u, 1.85);

      if (shape === 'straight') {
        // Bold angular straight-beveled executioner scythe
        z = hubZ + reachZ * u;
        y = hubY + (u < 0.3 ? lerp(0, 0.04, u / 0.3) : lerp(0.04, -dropY * 0.85, (u - 0.3) / 0.7));
      } else if (shape === 'hooked') {
        // Deep curling grim-reaper crescent curving back inward at the tip
        const arc = u * Math.PI * 0.78;
        z = hubZ + reachZ * Math.sin(arc);
        y = hubY + blade.width * 0.26 * Math.sin(u * Math.PI * 0.7) - dropY * 1.18 * (1 - Math.cos(arc));
      }

      return { y, z };
    },
    sampleProfile: (u) => {
      const tipStart = clamp(1 - blade.tipTaper * 1.15, 0.42, 0.92);
      const tipCollapse = u > tipStart ? Math.pow((u - tipStart) / (1 - tipStart), 1.3) : 0;
      const belly = u < 0.14 ? lerp(0.68, 1.05, smoothstep(0, 0.14, u)) : lerp(1.05, 0.88, u);
      const barbMod =
        shape === 'barbed' && u > 0.2 && u < 0.75
          ? 1.0 + 0.28 * Math.abs(Math.sin(u * Math.PI * 5.0))
          : 1.0;
      const activeW = blade.width * headWScale * belly * barbMod * (1 - tipCollapse * 0.97);
      const chip = evaluateEdgeChip(u, surface.chipDensity, surface.chipDepth, activeW, 'scythe', seed);
      return {
        edgeExtent: Math.max(0.001, activeW * 0.62 - chip * (1 - tipCollapse)),
        spineExtent: Math.max(0.001, activeW * 0.38),
        halfThickness: blade.thickness * 0.52 * lerp(1.0, 0.45, u) * (1 - tipCollapse * 0.82),
        ridgeOffset: activeW * 0.05,
        spineThicknessRatio: 0.72,
      };
    },
  });

  // 5. Rear counter-spur
  const spurLen = blade.length * 0.15;
  const rearSpur = buildCurvedPlanarBlade({
    steps: 14,
    edgeSign: 1,
    samplePoint: (u) => ({
      y: hubY + 0.015 + u * 0.055,
      z: hubZ - u * spurLen,
    }),
    sampleProfile: (u) => {
      const w = blade.width * 0.4 * headWScale * (1 - Math.pow(u, 1.2) * 0.95);
      return {
        edgeExtent: w * 0.55,
        spineExtent: w * 0.45,
        halfThickness: blade.thickness * 0.42 * (1 - u * 0.85),
        ridgeOffset: 0,
        spineThicknessRatio: 0.55,
      };
    },
  });

  return mergeMeshData([shaft, hubCollar, finialMesh, mainCrescent, rearSpur]);
}

/**
 * Builds Twin-Crescent Scythe (Kazeshini) with sleek continuous combat rod + full secondary head controls!
 */
function buildTwinScytheMeshData(params: ResolvedWeaponParams, baseY: number): MeshData {
  const { blade, surface, seed } = params;
  const hubFrac = clamp(blade.secondaryPosition ?? 0.64, 0.38, 0.82);
  const reachFrac = clamp(blade.secondaryLength ?? 0.44, 0.22, 0.78);
  const sweepDeg = clamp(blade.secondaryAngle ?? 22, -15, 60);
  const headWScale = clamp(blade.secondaryWidth ?? 1.0, 0.4, 1.65);
  const shape = blade.secondaryShape ?? 'curved';

  const shaftLen = blade.length * 0.78;
  const shaftTopY = baseY + shaftLen;
  const rShaft = 0.0138; // Exact flush match with combat_rod handle!

  const shaft = buildTaperedShaftMeshData(
    baseY - 0.006,
    shaftTopY,
    rShaft,
    rShaft,
    rShaft * 0.92,
    rShaft * 0.92,
    () => 0,
    14,
    12,
  );

  const spearLen = blade.length * 0.24;
  const spearTip = buildCurvedPlanarBlade({
    steps: 14,
    edgeSign: 1,
    samplePoint: (u) => ({
      y: shaftTopY - 0.015 + u * spearLen,
      z: 0,
    }),
    sampleProfile: (u) => {
      const w = blade.width * 0.28 * (1 - Math.pow(u, 1.25) * 0.96);
      return {
        edgeExtent: w * 0.5,
        spineExtent: w * 0.5,
        halfThickness: blade.thickness * 0.45 * (1 - u * 0.88),
        ridgeOffset: 0,
        spineThicknessRatio: 0.2,
      };
    },
  });

  const hubY = baseY + blade.length * hubFrac;
  const hubContour: Array<{ x: number; z: number }> = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    hubContour.push({
      x: Math.cos(a) * rShaft * 1.45,
      z: Math.sin(a) * rShaft * 1.65,
    });
  }
  const hubCollar = extrudeBeveledPolygonXZ(hubContour, hubY, 0.056, 0.01);

  const reachZ = blade.length * reachFrac;
  const sweepY = blade.length * (0.18 + ((sweepDeg + 15) / 75) * 0.34) + blade.curvature * 0.3;

  const buildCrescentWing = (dirZ: 1 | -1, dirY: 1 | -1): MeshData =>
    buildCurvedPlanarBlade({
      steps: 40,
      edgeSign: dirZ === 1 ? -1 : 1,
      samplePoint: (u) => {
        let z = dirZ * reachZ * Math.sin(u * Math.PI * 0.55);
        let y = hubY + dirY * (sweepY * Math.pow(u, 1.55) - blade.width * 0.14 * Math.sin(u * Math.PI));

        if (shape === 'straight') {
          z = dirZ * reachZ * u;
          y = hubY + dirY * sweepY * Math.pow(u, 1.15);
        } else if (shape === 'hooked') {
          const arc = u * Math.PI * 0.74;
          z = dirZ * reachZ * Math.sin(arc);
          y = hubY + dirY * sweepY * 1.22 * (1 - Math.cos(arc));
        }
        return { y, z };
      },
      sampleProfile: (u) => {
        const tipStart = clamp(1 - blade.tipTaper * 1.2, 0.35, 0.9);
        const tipCollapse = u > tipStart ? Math.pow((u - tipStart) / (1 - tipStart), 1.25) : 0;
        const flare = lerp(0.88, 1.1, Math.sin(u * Math.PI * 0.72));
        const barbMod =
          shape === 'barbed' && u > 0.25 && u < 0.75
            ? 1.0 + 0.28 * Math.abs(Math.sin(u * Math.PI * 4.0))
            : 1.0;
        const activeW = blade.width * headWScale * flare * barbMod * (1 - tipCollapse * 0.97);
        const chip = evaluateEdgeChip(u, surface.chipDensity, surface.chipDepth, activeW, 'twin_scythe', seed);
        return {
          edgeExtent: Math.max(0.001, activeW * 0.58 - chip * (1 - tipCollapse)),
          spineExtent: Math.max(0.001, activeW * 0.42),
          halfThickness: blade.thickness * 0.48 * lerp(1.0, 0.42, u) * (1 - tipCollapse * 0.85),
          ridgeOffset: activeW * 0.04,
          spineThicknessRatio: 0.68,
        };
      },
    });

  return mergeMeshData([
    shaft,
    spearTip,
    hubCollar,
    buildCrescentWing(1, -1),
    buildCrescentWing(-1, 1),
  ]);
}

/**
 * Builds Naginata Polearm Glaive with continuous polearm shaft + secondary blade ratio/curve/shape controls!
 */
function buildNaginataMeshData(params: ResolvedWeaponParams, baseY: number): MeshData {
  const { blade, surface, seed } = params;
  const style = resolveEffectiveHiltStyle(params);
  const haftFrac = clamp(blade.secondaryPosition ?? 0.54, 0.28, 0.76);
  const headLenFrac = clamp(blade.secondaryLength ?? 0.48, 0.25, 0.82);
  const curveMult = 0.65 + ((clamp(blade.secondaryAngle ?? 18, -25, 60) + 25) / 85) * 1.4;
  const headWScale = clamp(blade.secondaryWidth ?? 1.0, 0.45, 1.65);
  const shape = blade.secondaryShape ?? 'curved';

  const haftLen = blade.length * haftFrac;
  const headLen = blade.length * headLenFrac;
  const headStartY = baseY + haftLen - 0.02;
  const rShaft = style === 'polearm_staff' ? 0.0175 : clamp(blade.thickness * 0.92, 0.014, 0.021);

  const haft = buildTaperedShaftMeshData(
    baseY - 0.006,
    baseY + haftLen,
    rShaft,
    rShaft,
    rShaft * 1.0,
    rShaft * 1.24,
    (t) => -blade.curvature * 0.06 * t,
    16,
    12,
  );

  const ringContour: Array<{ x: number; z: number }> = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    ringContour.push({ x: Math.cos(a) * rShaft * 1.32, z: Math.sin(a) * rShaft * 1.68 });
  }
  const ring1 = extrudeBeveledPolygonXZ(ringContour, baseY + haftLen - 0.025, 0.032, 0.006);
  const ring2 = extrudeBeveledPolygonXZ(ringContour, baseY + haftLen - 0.11, 0.02, 0.004);

  const glaiveHead = buildCurvedPlanarBlade({
    steps: 40,
    edgeSign: 1,
    samplePoint: (u) => {
      const baseZ = -blade.curvature * 0.06;
      if (shape === 'straight') {
        return { y: headStartY + u * headLen, z: baseZ };
      }
      const sweep = shape === 'hooked' ? 1.55 : 1.0;
      return {
        y: headStartY + u * headLen,
        z: baseZ - blade.curvature * curveMult * sweep * Math.pow(u, 1.75),
      };
    },
    sampleProfile: (u) => {
      const tipStart = clamp(1 - blade.tipTaper * 1.25, 0.45, 0.92);
      const tipCollapse = u > tipStart ? Math.pow((u - tipStart) / (1 - tipStart), 1.35) : 0;
      const flare =
        u < 0.15
          ? lerp(0.56, 0.94, smoothstep(0, 0.15, u))
          : lerp(0.94, shape === 'barbed' ? 1.38 : 1.22, smoothstep(0.15, 0.72, u));
      const dorsalNotch =
        shape === 'barbed' && u > 0.56 && u < 0.7
          ? 0.65
          : 1.0;
      const activeW = blade.width * headWScale * flare * (1 - tipCollapse * 0.97);
      const chip = evaluateEdgeChip(u, surface.chipDensity, surface.chipDepth, activeW, 'naginata', seed);
      return {
        edgeExtent: Math.max(0.001, activeW * 0.72 - chip * (1 - tipCollapse)),
        spineExtent: Math.max(0.001, activeW * 0.28 * dorsalNotch),
        halfThickness: blade.thickness * 0.52 * lerp(1.0, 0.58, u) * (1 - tipCollapse * 0.88),
        ridgeOffset: -activeW * 0.08,
        spineThicknessRatio: 0.72,
      };
    },
  });

  return mergeMeshData([haft, ring1, ring2, glaiveHead]);
}

/**
 * Generates the primary blade procedural BufferGeometry data across all 12 bladed weapon archetypes.
 */
export function buildBladeMeshData(params: ResolvedWeaponParams): MeshData {
  const baseY = getBladeBaseY(params.hilt, params.guard, params.archetype);

  if (params.archetype === 'hooked') {
    return buildHookedBladeMeshData(params, baseY);
  }

  if (params.archetype === 'scythe') {
    return buildScytheMeshData(params, baseY);
  }

  if (params.archetype === 'twin_scythe') {
    return buildTwinScytheMeshData(params, baseY);
  }

  if (params.archetype === 'branched') {
    return buildBranchedBladeMeshData(params, baseY);
  }

  if (params.archetype === 'naginata') {
    return buildNaginataMeshData(params, baseY);
  }

  if (params.archetype === 'twin_prong') {
    return buildTwinProngMeshData(params, baseY);
  }

  if (params.archetype === 'double_blade') {
    const eachLen = params.blade.length * 0.52;
    const upperFrames = buildStandardBladeFrames(params, baseY, {
      lengthOverride: eachLen,
      flipEdge: false,
      flipY: false,
    });
    const lowerBaseY = -baseY;
    const lowerFrames = buildStandardBladeFrames(params, lowerBaseY, {
      lengthOverride: eachLen,
      flipEdge: true,
      flipY: true,
    });
    return mergeMeshData([
      loftBladeFromFrames(upperFrames, true),
      loftBladeFromFrames(lowerFrames, true),
    ]);
  }

  const frames = buildStandardBladeFrames(params, baseY);
  return loftBladeFromFrames(frames, true);
}

/**
 * Generates an offset Energy Aura shell hugging the blade cutting edge & tip for Shikai/Bankai.
 */
export function buildEnergyAuraMeshData(params: ResolvedWeaponParams): MeshData {
  if (!params.modifiers.energyAuraEdge) return emptyMeshData();

  const auraParams: ResolvedWeaponParams = {
    ...params,
    blade: {
      ...params.blade,
      length: params.blade.length * 1.025,
      width: params.blade.width * 1.34 + 0.022,
      thickness: params.blade.thickness * 1.42 + 0.007,
    },
    surface: {
      ...params.surface,
      chipDensity: params.surface.chipDensity * 0.35,
      chipDepth: params.surface.chipDepth * 0.35,
    },
  };

  return buildBladeMeshData(auraParams);
}

/**
 * Generates the Habaki (forged blade collar right above the Tsuba guard; skipped on polearm staffs & combat rods).
 */
export function buildHabakiMeshData(params: ResolvedWeaponParams): MeshData {
  const style = resolveEffectiveHiltStyle(params);
  if (style === 'polearm_staff' || style === 'combat_rod') {
    return emptyMeshData();
  }
  if (params.guard.shape === 'none' && params.archetype === 'cleaver') {
    return emptyMeshData();
  }
  const baseY = getBladeBaseY(params.hilt, params.guard, params.archetype);
  const height = clamp(params.blade.length * 0.04, 0.024, 0.05);
  const halfW = clamp(params.blade.width * 0.54, 0.018, 0.072);
  const halfT = clamp(params.blade.thickness * 0.78, 0.009, 0.024);

  const buildOne = (startY: number, dirY: 1 | -1): MeshData => {
    const frames: CrossSectionFrame[] = [0, 0.35, 1].map((t) => {
      const scale = lerp(1.06, 0.94, t);
      const edgeDir: Vec3 = { x: 0, y: 0, z: 1 };
      return {
        origin: { x: 0, y: startY + dirY * t * height, z: 0 },
        edgeDir,
        sideDir: computeRightHandedSideDir(dirY, 0, edgeDir),
        edgeExtent: halfW * scale * 1.05,
        spineExtent: halfW * scale * 0.82,
        halfThickness: halfT * scale,
        ridgeOffset: 0,
        spineThicknessRatio: 0.78,
        vCoord: t,
      };
    });
    return loftBladeFromFrames(frames, true);
  };

  if (params.archetype === 'double_blade') {
    return mergeMeshData([buildOne(baseY, 1), buildOne(-baseY, -1)]);
  }
  return buildOne(baseY, 1);
}

/**
 * Extrudes a 2D closed polygon contour (in XZ plane) along Y with beveled top/bottom rims.
 */
function extrudeBeveledPolygonXZ(
  contour: Array<{ x: number; z: number }>,
  yCenter: number,
  thickness: number,
  bevelSize: number,
): MeshData {
  const n = contour.length;
  if (n < 3) return emptyMeshData();

  const halfH = thickness * 0.5;
  const bevH = Math.min(bevelSize, halfH * 0.4);
  const innerScale = clamp(1 - bevelSize * 2.2, 0.72, 0.96);

  let cx = 0;
  let cz = 0;
  for (let i = 0; i < n; i++) {
    cx += contour[i].x;
    cz += contour[i].z;
  }
  cx /= n;
  cz /= n;

  const layers = [
    { y: yCenter - halfH, scale: innerScale },
    { y: yCenter - halfH + bevH, scale: 1.0 },
    { y: yCenter + halfH - bevH, scale: 1.0 },
    { y: yCenter + halfH, scale: innerScale },
  ];

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let band = 0; band < layers.length - 1; band++) {
    const l0 = layers[band];
    const l1 = layers[band + 1];
    const startV = positions.length / 3;

    for (let i = 0; i <= n; i++) {
      const pt = contour[i % n];
      const u = i / n;
      positions.push(cx + (pt.x - cx) * l0.scale, l0.y, cz + (pt.z - cz) * l0.scale);
      uvs.push(u, band / 3);
      positions.push(cx + (pt.x - cx) * l1.scale, l1.y, cz + (pt.z - cz) * l1.scale);
      uvs.push(u, (band + 1) / 3);
    }

    for (let i = 0; i < n; i++) {
      const a = startV + i * 2;
      const b = startV + i * 2 + 1;
      const c = startV + (i + 1) * 2;
      const d = startV + (i + 1) * 2 + 1;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const topLayer = layers[layers.length - 1];
  const topCenterIdx = positions.length / 3;
  positions.push(cx, topLayer.y, cz);
  uvs.push(0.5, 0.5);
  for (let i = 0; i < n; i++) {
    const pt = contour[i];
    positions.push(
      cx + (pt.x - cx) * topLayer.scale,
      topLayer.y,
      cz + (pt.z - cz) * topLayer.scale,
    );
    uvs.push(0.5 + pt.x * 4, 0.5 + pt.z * 4);
  }
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    indices.push(topCenterIdx, topCenterIdx + 1 + next, topCenterIdx + 1 + i);
  }

  const botLayer = layers[0];
  const botCenterIdx = positions.length / 3;
  positions.push(cx, botLayer.y, cz);
  uvs.push(0.5, 0.5);
  for (let i = 0; i < n; i++) {
    const pt = contour[i];
    positions.push(
      cx + (pt.x - cx) * botLayer.scale,
      botLayer.y,
      cz + (pt.z - cz) * botLayer.scale,
    );
    uvs.push(0.5 + pt.x * 4, 0.5 + pt.z * 4);
  }
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    indices.push(botCenterIdx, botCenterIdx + 1 + i, botCenterIdx + 1 + next);
  }

  return finalizeMeshData(positions, uvs, indices);
}

/**
 * Generates a single Tsuba Guard contour at a given yCenter (supporting all 10 guard shapes).
 */
function buildSingleGuardAtY(guard: GuardParams, yCenter: number, scaleMult = 1.0): MeshData {
  const rBase = 0.056 * guard.scale * scaleMult;
  const contour: Array<{ x: number; z: number }> = [];

  if (guard.shape === 'round') {
    const segs = 32;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      contour.push({
        x: Math.cos(a) * rBase * 0.86,
        z: Math.sin(a) * rBase * 1.05,
      });
    }
  } else if (guard.shape === 'octagonal') {
    const segs = 8;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2 + Math.PI / 8;
      contour.push({
        x: Math.cos(a) * rBase * 0.92,
        z: Math.sin(a) * rBase * 1.12,
      });
    }
  } else if (guard.shape === 'cross') {
    const arms = 4;
    const ptsPerArm = 6;
    const total = arms * ptsPerArm;
    for (let i = 0; i < total; i++) {
      const a = (i / total) * Math.PI * 2;
      const local = i % ptsPerArm;
      const armReach = local === 0 || local === 1 || local === 5 ? 1.38 : local === 3 ? 0.42 : 0.72;
      contour.push({
        x: Math.cos(a) * rBase * armReach,
        z: Math.sin(a) * rBase * armReach * 1.12,
      });
    }
  } else if (guard.shape === 'spiked') {
    const spikes = 8;
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i / (spikes * 2)) * Math.PI * 2;
      const isTip = i % 2 === 0;
      const majorSpike = i % 4 === 0 ? 1.55 : 1.18;
      const r = isTip ? rBase * majorSpike : rBase * 0.56;
      contour.push({
        x: Math.cos(a) * r,
        z: Math.sin(a) * r * 1.08,
      });
    }
  } else if (guard.shape === 'crescent') {
    const segs = 28;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const sinA = Math.sin(a);
      const cosA = Math.cos(a);
      const hornBoost = sinA > -0.1 ? 1.0 + 0.45 * Math.pow(Math.abs(cosA), 1.5) : 0.62;
      contour.push({
        x: cosA * rBase * 1.15 * hornBoost,
        z: sinA * rBase * (sinA >= 0 ? 1.32 : 0.58) + rBase * 0.22,
      });
    }
  } else if (guard.shape === 'diamond') {
    const pts = [
      { x: 0, z: rBase * 1.48 },
      { x: rBase * 0.42, z: rBase * 0.52 },
      { x: rBase * 0.96, z: 0 },
      { x: rBase * 0.42, z: -rBase * 0.52 },
      { x: 0, z: -rBase * 1.48 },
      { x: -rBase * 0.42, z: -rBase * 0.52 },
      { x: -rBase * 0.96, z: 0 },
      { x: -rBase * 0.42, z: rBase * 0.52 },
    ];
    const ordered = [pts[2], pts[1], pts[0], pts[7], pts[6], pts[5], pts[4], pts[3]];
    contour.push(...ordered);
  } else if (guard.shape === 'petal') {
    const segs = 48;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const lobe = 0.86 + 0.28 * Math.pow(Math.abs(Math.cos(a * 3)), 0.7);
      contour.push({
        x: Math.cos(a) * rBase * lobe * 0.95,
        z: Math.sin(a) * rBase * lobe * 1.12,
      });
    }
  } else if (guard.shape === 'winged') {
    const segs = 32;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const sinA = Math.sin(a);
      const cosA = Math.cos(a);
      const wingSpread = 0.55 + 1.15 * Math.pow(Math.abs(sinA), 1.4);
      const featherNotch = 1.0 - 0.16 * Math.abs(Math.sin(a * 6));
      contour.push({
        x: cosA * rBase * 0.72 * featherNotch,
        z: sinA * rBase * wingSpread * featherNotch,
      });
    }
  } else if (guard.shape === 'swirl') {
    const arms = 4;
    const ptsPerArm = 8;
    const total = arms * ptsPerArm;
    for (let i = 0; i < total; i++) {
      const local = i % ptsPerArm;
      const armIdx = Math.floor(i / ptsPerArm);
      const baseAngle = (armIdx / arms) * Math.PI * 2;
      const stepAngle = (local / ptsPerArm) * (Math.PI * 2 / arms);
      const reachTable = [0.62, 1.38, 1.46, 1.18, 0.78, 0.56, 0.52, 0.58];
      const twistTable = [0.0, 0.14, 0.3, 0.26, 0.1, 0.0, 0.0, 0.0];
      const a = baseAngle + stepAngle + twistTable[local];
      const r = rBase * reachTable[local];
      contour.push({
        x: Math.cos(a) * r * 0.96,
        z: Math.sin(a) * r * 1.08,
      });
    }
  }

  const mainPlate = extrudeBeveledPolygonXZ(contour, yCenter, guard.thickness, guard.thickness * 0.25);

  const seppaContour: Array<{ x: number; z: number }> = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    seppaContour.push({
      x: Math.cos(a) * Math.min(rBase * 0.42, 0.028),
      z: Math.sin(a) * Math.min(rBase * 0.62, 0.042),
    });
  }
  const seppaPlate = extrudeBeveledPolygonXZ(
    seppaContour,
    yCenter,
    guard.thickness * 1.48,
    guard.thickness * 0.16,
  );

  return mergeMeshData([mainPlate, seppaPlate]);
}

/**
 * Procedurally generates the Guard (Tsuba) or polearm collar flange fit for the weapon type.
 */
export function buildGuardMeshData(params: ResolvedWeaponParams): MeshData {
  const { guard, hilt, archetype, blade } = params;
  if (guard.shape === 'none') return emptyMeshData();

  const style = resolveEffectiveHiltStyle(params);

  // Polearm staffs & combat rods do NOT wear a katana sword guard at the grip!
  // On polearm_staff (Scythe/Naginata), place a sleek scaled collar flange up at the blade-head socket instead!
  if (style === 'combat_rod') {
    return emptyMeshData();
  }
  if (style === 'polearm_staff') {
    const baseY = getBladeBaseY(hilt, guard, archetype);
    const socketFrac =
      archetype === 'naginata'
        ? clamp(blade.secondaryPosition ?? 0.54, 0.28, 0.76)
        : clamp((blade.secondaryPosition ?? 0.82) - 0.08, 0.35, 0.8);
    const socketY = baseY + blade.length * socketFrac;
    const zShift =
      archetype === 'scythe'
        ? -blade.curvature * 0.14 * Math.pow(socketFrac, 1.7)
        : -blade.curvature * 0.06;
    const rawFlange = buildSingleGuardAtY(guard, socketY, 0.72);
    // Offset flange Z slightly to align with curved polearm shaft
    if (Math.abs(zShift) > 1e-4 && rawFlange.positions.length > 0) {
      for (let i = 2; i < rawFlange.positions.length; i += 3) {
        rawFlange.positions[i] += zShift;
      }
    }
    return rawFlange;
  }

  const halfLen = style === 'twin_staff' ? Math.max(hilt.length, 0.44) * 0.5 : hilt.length * 0.5;
  const yTop = halfLen + guard.thickness * 0.5;
  const topGuard = buildSingleGuardAtY(guard, yTop, 1.0);

  if (archetype === 'double_blade') {
    const yBot = -halfLen - guard.thickness * 0.5;
    const botGuard = buildSingleGuardAtY(guard, yBot, 1.0);
    return mergeMeshData([topGuard, botGuard]);
  }

  return topGuard;
}

/**
 * Generates the Weapon-Appropriate Hilt / Polearm Grip strictly centered around (0, 0, 0).
 */
export function buildHiltMeshData(params: ResolvedWeaponParams): MeshData {
  const { hilt, archetype } = params;
  const style = resolveEffectiveHiltStyle(params);
  const effectiveLen =
    style === 'twin_staff'
      ? Math.max(hilt.length, 0.44)
      : style === 'polearm_staff'
        ? Math.max(hilt.length, 0.38)
        : hilt.length;
  const halfLen = effectiveLen * 0.5;
  const rings = 22;
  const radSegs = 18;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Cross-section tailored to weapon type!
  let rxBase = 0.0155;
  let rzBase = 0.0235;
  let useWaistPinch = true;
  let useCurve = true;

  if (style === 'polearm_staff') {
    // Round/cylindrical two-handed polearm grip sleeve (just 1.2mm wider than 0.0175m shaft!)
    rxBase = 0.0188;
    rzBase = 0.0188;
    useWaistPinch = false;
    useCurve = false;
  } else if (style === 'combat_rod') {
    // Sleek slim combat rod grip tape (Kazeshini)
    rxBase = 0.015;
    rzBase = 0.015;
    useWaistPinch = false;
    useCurve = false;
  } else if (style === 'twin_staff') {
    // Balanced sturdy symmetrical twinblade staff grip
    rxBase = 0.0178;
    rzBase = 0.0195;
    useWaistPinch = false;
    useCurve = false;
  } else if (archetype === 'cleaver') {
    // Reinforced sturdy oval tang grip for oversized executioner cleaver
    rxBase = 0.017;
    rzBase = 0.027;
  }

  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    const y = lerp(-halfLen, halfLen, t);
    const waist = useWaistPinch ? 1.0 - 0.08 * Math.sin(t * Math.PI) : 1.0;
    const zCurve = useCurve ? -hilt.curve * Math.pow(1 - t, 1.8) : 0;
    const rx = rxBase * waist;
    const rz = rzBase * waist;

    for (let j = 0; j <= radSegs; j++) {
      const u = j / radSegs;
      const theta = u * Math.PI * 2;
      const x = Math.cos(theta) * rx;
      const z = zCurve + Math.sin(theta) * rz;
      positions.push(x, y, z);
      uvs.push(u * 2, t * (effectiveLen / 0.14));
    }
  }

  const stride = radSegs + 1;
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < radSegs; j++) {
      const a = i * stride + j;
      const b = a + 1;
      const c = (i + 1) * stride + j;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  return finalizeMeshData(positions, uvs, indices);
}

/**
 * Generates weapon-appropriate Hilt Hardware:
 * - Katana Tsuka: Fuchi & Kashira oval metal caps
 * - Polearm Staff: Forged grip-stop rings + continuous lower polearm shaft extension + tapered Ishizuki butt-ferrule!
 * - Combat Rod: Flush slim grip-border rings + lower rod tail + forged eyelet cap!
 * - Twin Staff: Symmetrical top & bottom flanged socket collars!
 */
export function buildHiltFittingsMeshData(params: ResolvedWeaponParams): MeshData {
  const { hilt, archetype } = params;
  const style = resolveEffectiveHiltStyle(params);
  const effectiveLen =
    style === 'twin_staff'
      ? Math.max(hilt.length, 0.44)
      : style === 'polearm_staff'
        ? Math.max(hilt.length, 0.38)
        : hilt.length;
  const halfLen = effectiveLen * 0.5;

  if (style === 'polearm_staff') {
    const rShaft = 0.0175;
    const tailLen = getPolearmLowerTailLength(params);
    const parts: MeshData[] = [];

    // 1. Continuous lower polearm shaft extending cleanly below the wrapped grip
    parts.push(
      buildTaperedShaftMeshData(
        -halfLen - tailLen,
        -halfLen + 0.005,
        rShaft * 0.96,
        rShaft * 0.96,
        rShaft,
        rShaft,
        () => 0,
        10,
        12,
      ),
    );

    // 2. Forged grip-stop metallic rings framing top, middle, and bottom of the wrapped grip
    const ringContour: Array<{ x: number; z: number }> = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ringContour.push({ x: Math.cos(a) * (rShaft * 1.24), z: Math.sin(a) * (rShaft * 1.24) });
    }
    parts.push(extrudeBeveledPolygonXZ(ringContour, halfLen, 0.022, 0.005));
    parts.push(extrudeBeveledPolygonXZ(ringContour, -halfLen, 0.022, 0.005));

    // 3. Authentic forged tapered Ishizuki polearm butt-cap shoe at the bottom of the lower shaft
    const capY = -halfLen - tailLen;
    parts.push(
      buildTaperedShaftMeshData(
        capY - 0.048,
        capY + 0.015,
        rShaft * 0.55,
        rShaft * 0.55,
        rShaft * 1.18,
        rShaft * 1.18,
        () => 0,
        6,
        10,
      ),
    );
    return mergeMeshData(parts);
  }

  if (style === 'combat_rod') {
    const rRod = 0.0138;
    const tailLen = getPolearmLowerTailLength(params);
    const parts: MeshData[] = [];

    // Continuous slim lower metal rod tail
    parts.push(
      buildTaperedShaftMeshData(
        -halfLen - tailLen,
        -halfLen + 0.004,
        rRod,
        rRod,
        rRod,
        rRod,
        () => 0,
        6,
        12,
      ),
    );

    // Flush slim metallic grip-border bands
    const bandContour: Array<{ x: number; z: number }> = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      bandContour.push({ x: Math.cos(a) * (rRod * 1.22), z: Math.sin(a) * (rRod * 1.22) });
    }
    parts.push(extrudeBeveledPolygonXZ(bandContour, halfLen, 0.014, 0.003));
    parts.push(extrudeBeveledPolygonXZ(bandContour, -halfLen, 0.014, 0.003));
    parts.push(extrudeBeveledPolygonXZ(bandContour, -halfLen - tailLen - 0.008, 0.022, 0.005));
    return mergeMeshData(parts);
  }

  if (style === 'twin_staff') {
    const collarContour: Array<{ x: number; z: number }> = [];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      collarContour.push({ x: Math.cos(a) * 0.021, z: Math.sin(a) * 0.023 });
    }
    const topCollar = extrudeBeveledPolygonXZ(collarContour, halfLen - 0.014, 0.028, 0.006);
    const botCollar = extrudeBeveledPolygonXZ(collarContour, -halfLen + 0.014, 0.028, 0.006);
    const midBand = extrudeBeveledPolygonXZ(collarContour, 0, 0.024, 0.005);
    return mergeMeshData([topCollar, midBand, botCollar]);
  }

  // Standard katana_tsuka Fuchi & Kashira
  const capRx = archetype === 'cleaver' ? 0.019 : 0.0175;
  const capRz = archetype === 'cleaver' ? 0.0295 : 0.026;
  const capContour: Array<{ x: number; z: number }> = [];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    capContour.push({
      x: Math.cos(a) * capRx,
      z: Math.sin(a) * capRz,
    });
  }

  const fuchi = extrudeBeveledPolygonXZ(capContour, halfLen - 0.012, 0.024, 0.004);
  const zBot = archetype === 'double_blade' ? 0 : -hilt.curve;
  const kashiraContour = capContour.map((pt) => ({ x: pt.x, z: pt.z + zBot }));
  const kashira = extrudeBeveledPolygonXZ(
    kashiraContour,
    archetype === 'double_blade' ? -halfLen + 0.012 : -halfLen - 0.008,
    0.026,
    0.006,
  );

  return mergeMeshData([fuchi, kashira]);
}

/**
 * Helper: Procedural Torus mesh data (for rings and chain links).
 */
export function buildTorusMeshData(
  majorRadius: number,
  tubeRadius: number,
  radialSegs: number,
  tubularSegs: number,
  offset: Vec3,
  rotX = 0,
  rotY = 0,
  rotZ = 0,
  stretchY = 1,
): MeshData {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const cx = Math.cos(rotX);
  const sx = Math.sin(rotX);
  const cy = Math.cos(rotY);
  const sy = Math.sin(rotY);
  const cz = Math.cos(rotZ);
  const sz = Math.sin(rotZ);

  const rotatePoint = (px: number, py: number, pz: number): Vec3 => {
    const y1 = py * cx - pz * sx;
    const z1 = py * sx + pz * cx;
    const x1 = px;
    const x2 = x1 * cy + z1 * sy;
    const z2 = -x1 * sy + z1 * cy;
    const y2 = y1;
    return {
      x: x2 * cz - y2 * sz + offset.x,
      y: x2 * sz + y2 * cz + offset.y,
      z: z2 + offset.z,
    };
  };

  for (let j = 0; j <= radialSegs; j++) {
    const v = (j / radialSegs) * Math.PI * 2;
    const cosV = Math.cos(v);
    const sinV = Math.sin(v);

    for (let i = 0; i <= tubularSegs; i++) {
      const u = (i / tubularSegs) * Math.PI * 2;
      const cosU = Math.cos(u);
      const sinU = Math.sin(u);

      const x = (majorRadius + tubeRadius * cosV) * cosU;
      const y = (majorRadius + tubeRadius * cosV) * sinU * stretchY;
      const z = tubeRadius * sinV;

      const wp = rotatePoint(x, y, z);
      positions.push(wp.x, wp.y, wp.z);
      uvs.push(i / tubularSegs, j / radialSegs);
    }
  }

  const stride = tubularSegs + 1;
  for (let j = 0; j < radialSegs; j++) {
    for (let i = 0; i < tubularSegs; i++) {
      const a = j * stride + i;
      const b = (j + 1) * stride + i;
      const c = (j + 1) * stride + i + 1;
      const d = j * stride + i + 1;
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  return finalizeMeshData(positions, uvs, indices);
}

/**
 * Helper: Builds a single sweeping anime cloth ribbon streamer starting at (0, pommelY, pommelZ).
 */
function buildClothStreamerMeshData(
  pommelY: number,
  pommelZ: number,
  streamerLen: number,
  dirZ: number,
  xPhase: number,
  halfW = 0.02,
): MeshData {
  const segs = 22;
  const halfT = 0.0028;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const y = pommelY - t * streamerLen;
    const z = pommelZ + dirZ * (t * 0.155 + Math.sin(t * Math.PI * 1.2) * 0.042);
    const xWave = Math.sin(t * Math.PI * 2.1 + xPhase) * 0.026;
    const w = halfW * lerp(0.82, 1.38, t) * (t > 0.86 ? lerp(1, 0.16, (t - 0.86) / 0.14) : 1);

    positions.push(
      xWave - halfT, y, z - w,
      xWave + halfT, y, z - w,
      xWave + halfT, y, z + w,
      xWave - halfT, y, z + w,
    );
    uvs.push(0, t * 4, 0.2, t * 4, 0.8, t * 4, 1, t * 4);
  }

  for (let i = 0; i < segs; i++) {
    const r0 = i * 4;
    const r1 = (i + 1) * 4;
    for (let side = 0; side < 4; side++) {
      const next = (side + 1) % 4;
      indices.push(r0 + side, r1 + side, r0 + next);
      indices.push(r0 + next, r1 + side, r1 + next);
    }
  }

  return finalizeMeshData(positions, uvs, indices);
}

/**
 * Generates all 9 Pommel Attachments positioned cleanly at the exact weapon butt-end anchor.
 */
export function buildPommelAttachmentMeshData(
  params: ResolvedWeaponParams,
  options?: { suppressDanglingChain?: boolean },
): PommelMeshBundle {
  const { hilt, modifiers, archetype } = params;
  if (archetype === 'double_blade') {
    return {
      metalMesh: emptyMeshData(),
      clothMesh: emptyMeshData(),
      ofudaMesh: emptyMeshData(),
      glowOrbMesh: emptyMeshData(),
    };
  }

  const style = resolveEffectiveHiltStyle(params);
  const attach = hilt.pommelAttachment;
  const pommelY = getPommelAnchorY(params);
  const pommelZ = style === 'katana_tsuka' ? -hilt.curve : 0;

  const metalParts: MeshData[] = [];
  const clothParts: MeshData[] = [];
  const ofudaParts: MeshData[] = [];
  const glowOrbParts: MeshData[] = [];

  if (attach === 'ring') {
    metalParts.push(
      buildTorusMeshData(0.024, 0.0055, 10, 20, { x: 0, y: pommelY - 0.022, z: pommelZ }, 0, Math.PI * 0.5, 0),
    );
  }

  const wantsSingleChain =
    !options?.suppressDanglingChain &&
    (attach === 'chain' || attach === 'ofuda_chain' || modifiers.chainAttachments);

  if (wantsSingleChain) {
    const isOfuda = attach === 'ofuda_chain';
    const chainLen = modifiers.chainAttachments
      ? Math.max(modifiers.chainLength, isOfuda ? 0.52 : 0.36)
      : isOfuda
        ? 0.54
        : 0.38;
    const linkRadius = 0.0165;
    const linkStep = 0.034;
    const linkCount = Math.max(5, Math.min(28, Math.round(chainLen / linkStep)));

    for (let i = 0; i < linkCount; i++) {
      const t = i / linkCount;
      const swayZ = pommelZ - Math.sin(t * Math.PI * 1.15) * (isOfuda ? 0.14 : 0.07) - (isOfuda ? t * 0.12 : 0);
      const swayX = Math.sin(t * Math.PI * 2.0) * 0.02;
      const y = pommelY - 0.018 - i * linkStep;
      const altRotY = i % 2 === 0 ? 0 : Math.PI * 0.5;
      metalParts.push(
        buildTorusMeshData(
          linkRadius,
          0.0044,
          8,
          14,
          { x: swayX, y, z: swayZ },
          0,
          altRotY,
          0,
          1.35,
        ),
      );

      if (isOfuda && i >= 2 && i % 3 === 2 && ofudaParts.length < 5) {
        ofudaParts.push(
          buildOfudaCardMeshData(
            { x: swayX, y: y - 0.008, z: swayZ },
            0.048,
            0.105,
            0.0045,
            (ofudaParts.length % 2 === 0 ? 1 : -1) * 0.22,
            0.12,
          ),
        );
      }
    }
  }

  if (attach === 'tassel') {
    clothParts.push(buildClothStreamerMeshData(pommelY, pommelZ, 0.44, -1, 0, 0.019));
  } else if (attach === 'double_tassel') {
    metalParts.push(
      buildTorusMeshData(0.018, 0.0045, 8, 16, { x: 0, y: pommelY - 0.014, z: pommelZ }, 0, Math.PI * 0.5, 0),
    );
    clothParts.push(buildClothStreamerMeshData(pommelY - 0.018, pommelZ, 0.48, -1.15, 0, 0.022));
    clothParts.push(buildClothStreamerMeshData(pommelY - 0.018, pommelZ, 0.42, 0.95, 1.4, 0.018));
  } else if (attach === 'pommel_spike') {
    const spikeLen = 0.16;
    const spike = buildTaperedShaftMeshData(
      pommelY - spikeLen,
      pommelY + 0.006,
      0.001,
      0.001,
      0.016,
      0.02,
      () => pommelZ,
      8,
      6,
    );
    metalParts.push(spike);
  } else if (attach === 'crescent_tail') {
    metalParts.push(
      buildTorusMeshData(0.016, 0.0042, 8, 16, { x: 0, y: pommelY - 0.015, z: pommelZ }, 0, Math.PI * 0.5, 0),
    );
    const moonR = 0.068;
    const moonCenterY = pommelY - 0.088;
    const crescentFinial = buildCurvedPlanarBlade({
      steps: 24,
      edgeSign: 1,
      capBase: false,
      samplePoint: (u) => {
        const a = lerp(-Math.PI * 0.72, Math.PI * 0.72, u);
        return {
          y: moonCenterY + Math.cos(a) * moonR,
          z: pommelZ + Math.sin(a) * moonR,
        };
      },
      sampleProfile: (u) => {
        const taper = Math.sin(u * Math.PI);
        const w = 0.028 * Math.pow(Math.max(0.04, taper), 0.75);
        return {
          edgeExtent: w * 0.55,
          spineExtent: w * 0.45,
          halfThickness: 0.006 * Math.max(0.2, taper),
          ridgeOffset: 0,
          spineThicknessRatio: 0.4,
        };
      },
    });
    metalParts.push(crescentFinial);
  } else if (attach === 'weighted_orb') {
    metalParts.push(
      buildTorusMeshData(0.032, 0.006, 8, 20, { x: 0, y: pommelY - 0.042, z: pommelZ }, 0, Math.PI * 0.5, 0),
    );
    metalParts.push(
      buildTorusMeshData(0.032, 0.0055, 8, 20, { x: 0, y: pommelY - 0.042, z: pommelZ }, 0, 0, 0),
    );
    glowOrbParts.push(
      buildFacetedSphereMeshData({ x: 0, y: pommelY - 0.042, z: pommelZ }, 0.027, 8, 12),
    );
  }

  return {
    metalMesh: mergeMeshData(metalParts),
    clothMesh: mergeMeshData(clothParts),
    ofudaMesh: mergeMeshData(ofudaParts),
    glowOrbMesh: mergeMeshData(glowOrbParts),
  };
}

/**
 * Generates a draped connecting catenary chain (and optional Ofuda spirit talismans)
 * linking the two pommels of a Dual-Wield pair.
 */
export function buildDualConnectingChainMeshData(
  startPt: Vec3,
  endPt: Vec3,
  sagMeters: number,
  includeOfuda: boolean,
): { metalMesh: MeshData; ofudaMesh: MeshData } {
  const dist = Math.hypot(endPt.x - startPt.x, endPt.y - startPt.y, endPt.z - startPt.z);
  const linkStep = 0.034;
  const linkCount = Math.max(10, Math.min(34, Math.round((dist + sagMeters * 1.4) / linkStep)));

  const metalParts: MeshData[] = [];
  const ofudaParts: MeshData[] = [];

  for (let i = 0; i <= linkCount; i++) {
    const t = i / linkCount;
    const x = lerp(startPt.x, endPt.x, t);
    const z = lerp(startPt.z, endPt.z, t);
    const sag = 4 * t * (1 - t) * sagMeters;
    const y = lerp(startPt.y, endPt.y, t) - sag;

    const dtdz = endPt.z - startPt.z;
    const dtdy = endPt.y - startPt.y - 4 * (1 - 2 * t) * sagMeters;
    const slopeAngle = Math.atan2(dtdy, dtdz || 1e-4);
    const altRot = i % 2 === 0 ? 0 : Math.PI * 0.5;

    metalParts.push(
      buildTorusMeshData(
        0.0155,
        0.0042,
        8,
        14,
        { x, y, z },
        slopeAngle + Math.PI * 0.5,
        altRot,
        0,
        1.32,
      ),
    );

    if (includeOfuda && i >= 2 && i <= linkCount - 2) {
      const targetIndices = [
        Math.round(linkCount * 0.18),
        Math.round(linkCount * 0.34),
        Math.round(linkCount * 0.5),
        Math.round(linkCount * 0.66),
        Math.round(linkCount * 0.82),
      ];
      if (targetIndices.includes(i)) {
        ofudaParts.push(
          buildOfudaCardMeshData(
            { x, y: y - 0.008, z },
            0.048,
            0.108,
            0.0045,
            (t - 0.5) * 0.35,
            (t - 0.5) * 0.18,
          ),
        );
      }
    }
  }

  return {
    metalMesh: mergeMeshData(metalParts),
    ofudaMesh: mergeMeshData(ofudaParts),
  };
}

/**
 * Generates procedural spiral cloth/bandage wraps around the lower blade & hilt transition (Shikai/Bankai modifier).
 */
export function buildBladeBandagesMeshData(params: ResolvedWeaponParams): MeshData {
  if (!params.modifiers.bladeBandages) return emptyMeshData();

  const baseY = getBladeBaseY(params.hilt, params.guard, params.archetype);
  const wrapHeight = Math.min(params.blade.length * 0.24, 0.3);
  const turns = 6.5;
  const steps = 96;
  const bandHalfHeight = 0.024;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const spineBias = lerp(0.5, 0.2, params.blade.asymmetry);
  const style = resolveEffectiveHiltStyle(params);
  const isPole = style === 'polearm_staff' || style === 'combat_rod';

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = t * turns * Math.PI * 2;
    const yCenter = baseY + 0.008 + t * wrapHeight;
    const bladeFrac = clamp((yCenter - baseY) / params.blade.length, 0, 1);

    let widthFactor = 1.0;
    if (params.archetype === 'cleaver' && bladeFrac < 0.07) {
      widthFactor = lerp(0.36, 1.02, smoothstep(0, 0.07, bladeFrac));
    } else if (params.archetype === 'jagged') {
      widthFactor = lerp(0.84, 1.05, bladeFrac);
    }

    const localW = isPole ? 0.036 : params.blade.width * widthFactor;
    const edgeZ = localW * (1 - spineBias);
    const spineZ = -localW * spineBias;
    const midZ = isPole ? 0 : (edgeZ + spineZ) * 0.5;
    const rz = isPole ? 0.022 : (edgeZ - spineZ) * 0.5 + 0.004;
    const rx = isPole ? 0.022 : params.blade.thickness * 0.54 + 0.005;
    const zCurve = isPole ? 0 : -params.blade.curvature * Math.pow(bladeFrac, 1.8);

    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const x = cosA * rx;
    const z = zCurve + midZ + sinA * rz;

    positions.push(x, yCenter - bandHalfHeight, z);
    uvs.push(t * 7, 0);
    positions.push(x, yCenter + bandHalfHeight, z);
    uvs.push(t * 7, 1);
  }

  for (let i = 0; i < steps; i++) {
    const a = i * 2;
    const b = i * 2 + 1;
    const c = (i + 1) * 2;
    const d = (i + 1) * 2 + 1;
    indices.push(a, b, c);
    indices.push(b, d, c);
  }

  const tailStartIdx = positions.length / 3;
  const tailSegs = 14;
  const tailLen = 0.28;
  for (let i = 0; i <= tailSegs; i++) {
    const u = i / tailSegs;
    const ty = baseY + 0.04 - u * 0.14;
    const tz = -(isPole ? 0.024 : params.blade.width * spineBias + 0.008) - u * tailLen;
    const tx = Math.sin(u * Math.PI * 1.8) * 0.025;
    const hw = 0.015 * lerp(1, 0.35, u);
    positions.push(tx, ty - hw, tz);
    uvs.push(u * 3, 0);
    positions.push(tx, ty + hw, tz);
    uvs.push(u * 3, 1);
  }
  for (let i = 0; i < tailSegs; i++) {
    const a = tailStartIdx + i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c);
    indices.push(b, d, c);
  }

  return finalizeMeshData(positions, uvs, indices);
}

/**
 * Generates individual Floating Orbiting Ring geometry + orbit placement descriptors.
 */
export interface FloatingRingDescriptor {
  mesh: MeshData;
  anchorY: number;
  tiltX: number;
  tiltZ: number;
  orbitSpeed: number;
  phase: number;
}

export function buildFloatingRingsData(params: ResolvedWeaponParams): FloatingRingDescriptor[] {
  const count = Math.max(0, Math.min(6, Math.round(params.modifiers.floatingRings)));
  if (count === 0) return [];

  const baseY = getBladeBaseY(params.hilt, params.guard, params.archetype);
  const result: FloatingRingDescriptor[] = [];

  for (let i = 0; i < count; i++) {
    const frac = count === 1 ? 0.35 : lerp(0.18, 0.78, i / (count - 1));
    const anchorY =
      params.archetype === 'double_blade'
        ? lerp(-params.blade.length * 0.35, params.blade.length * 0.35, count === 1 ? 0.5 : i / (count - 1))
        : baseY + params.blade.length * frac;
    const radius = params.modifiers.ringRadius * lerp(1.0, 0.78, i / Math.max(1, count));
    const tube = clamp(radius * 0.055, 0.008, 0.018);

    const ringBody = buildTorusMeshData(radius, tube, 6, 28, { x: 0, y: 0, z: 0 }, Math.PI * 0.5, 0, 0);

    const spikes: MeshData[] = [ringBody];
    for (let s = 0; s < 4; s++) {
      const a = (s / 4) * Math.PI * 2;
      const sx = Math.cos(a) * (radius + tube * 1.4);
      const sz = Math.sin(a) * (radius + tube * 1.4);
      const nodeContour = [
        { x: sx + Math.cos(a) * tube * 2.2, z: sz + Math.sin(a) * tube * 2.2 },
        { x: sx - Math.sin(a) * tube * 1.1, z: sz + Math.cos(a) * tube * 1.1 },
        { x: sx - Math.cos(a) * tube * 1.2, z: sz - Math.sin(a) * tube * 1.2 },
        { x: sx + Math.sin(a) * tube * 1.1, z: sz - Math.cos(a) * tube * 1.1 },
      ];
      spikes.push(extrudeBeveledPolygonXZ(nodeContour, 0, tube * 1.5, tube * 0.25));
    }

    result.push({
      mesh: mergeMeshData(spikes),
      anchorY,
      tiltX: (i % 2 === 0 ? 1 : -1) * (0.28 + (i % 3) * 0.14),
      tiltZ: (i % 2 === 0 ? -1 : 1) * (0.22 + (i % 2) * 0.16),
      orbitSpeed: (i % 2 === 0 ? 1 : -1) * (0.55 + i * 0.15),
      phase: (i / count) * Math.PI * 2,
    });
  }

  return result;
}

/**
 * Computes exact weapon dimensions & mesh triangle/vertex counts for HUD telemetry.
 */
export function computeWeaponMetrics(
  params: ResolvedWeaponParams,
  meshes: MeshData[],
  meshMultiplier = 1,
): WeaponMetrics {
  let vertexCount = 0;
  let triangleCount = 0;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (const m of meshes) {
    vertexCount += m.positions.length / 3;
    triangleCount += m.indices.length / 3;
    for (let i = 0; i < m.positions.length; i += 3) {
      const y = m.positions[i + 1];
      const z = m.positions[i + 2];
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }
  }

  const totalLengthMeters = isFinite(maxY - minY) ? maxY - minY : params.blade.length + params.hilt.length;
  const maxWidthMeters = isFinite(maxZ - minZ) ? maxZ - minZ : params.blade.width;

  return {
    totalLengthMeters,
    bladeLengthMeters: params.blade.length,
    hiltLengthMeters: params.hilt.length,
    maxWidthMeters,
    vertexCount: vertexCount * meshMultiplier,
    triangleCount: triangleCount * meshMultiplier,
  };
}
