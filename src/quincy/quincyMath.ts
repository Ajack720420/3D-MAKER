import { MeshData, WeaponMetrics } from '../zanpakuto/proceduralMath';
import {
  QuincyBowArchetype,
  QuincyBowGeometryParams,
  QuincyCrossStyle,
  ResolvedQuincyParams,
} from './quincyTypes';

/**
 * Pure, Unity-portable procedural 3D mesh generation math for Quincy Spirit Bows.
 * Coordinate convention (matches Zanpakuto & Unity):
 * - Grip center strictly at (0, 0, 0)
 * - Bow aims forward along +Z, bowstring draws backward along -Z
 * - Vertical bow limbs span along +/-Y (Crossbow limbs span along +/-X)
 */

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function vSub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function vCross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function vNorm(a: Vec3): Vec3 {
  const len = Math.hypot(a.x, a.y, a.z);
  if (len < 1e-8) return { x: 0, y: 1, z: 0 };
  return { x: a.x / len, y: a.y / len, z: a.z / len };
}

export function computeVertexNormals(positions: Float32Array, indices: Uint32Array): Float32Array {
  const normals = new Float32Array(positions.length);
  for (let i = 0; i < indices.length; i += 3) {
    const ia = indices[i] * 3;
    const ib = indices[i + 1] * 3;
    const ic = indices[i + 2] * 3;

    const ax = positions[ia],
      ay = positions[ia + 1],
      az = positions[ia + 2];
    const bx = positions[ib],
      by = positions[ib + 1],
      bz = positions[ib + 2];
    const cx = positions[ic],
      cy = positions[ic + 1],
      cz = positions[ic + 2];

    const e1x = bx - ax,
      e1y = by - ay,
      e1z = bz - az;
    const e2x = cx - ax,
      e2y = cy - ay,
      e2z = cz - az;

    const nx = e1y * e2z - e1z * e2y;
    const ny = e1z * e2x - e1x * e2z;
    const nz = e1x * e2y - e1y * e2x;

    normals[ia] += nx;
    normals[ia + 1] += ny;
    normals[ia + 2] += nz;
    normals[ib] += nx;
    normals[ib + 1] += ny;
    normals[ib + 2] += nz;
    normals[ic] += nx;
    normals[ic + 1] += ny;
    normals[ic + 2] += nz;
  }

  for (let i = 0; i < normals.length; i += 3) {
    const len = Math.hypot(normals[i], normals[i + 1], normals[i + 2]);
    if (len > 1e-8) {
      normals[i] /= len;
      normals[i + 1] /= len;
      normals[i + 2] /= len;
    } else {
      normals[i] = 1;
      normals[i + 1] = 0;
      normals[i + 2] = 0;
    }
  }
  return normals;
}

export function mergeMeshData(parts: MeshData[]): MeshData {
  let totalVerts = 0;
  let totalIndices = 0;
  for (const p of parts) {
    totalVerts += p.positions.length / 3;
    totalIndices += p.indices.length;
  }
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const indices = new Uint32Array(totalIndices);

  let vOffset = 0;
  let iOffset = 0;
  for (const p of parts) {
    positions.set(p.positions, vOffset * 3);
    normals.set(p.normals, vOffset * 3);
    uvs.set(p.uvs, vOffset * 2);
    for (let k = 0; k < p.indices.length; k++) {
      indices[iOffset + k] = p.indices[k] + vOffset;
    }
    vOffset += p.positions.length / 3;
    iOffset += p.indices.length;
  }

  return { positions, normals, uvs, indices };
}

/**
 * Ensures closed solid meshes have strictly positive signed volume (outward CCW normals).
 */
function ensureOutwardWinding(positions: Float32Array, indices: Uint32Array): Uint32Array {
  let vol6 = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const ia = indices[i] * 3;
    const ib = indices[i + 1] * 3;
    const ic = indices[i + 2] * 3;
    const ax = positions[ia],
      ay = positions[ia + 1],
      az = positions[ia + 2];
    const bx = positions[ib],
      by = positions[ib + 1],
      bz = positions[ib + 2];
    const cx = positions[ic],
      cy = positions[ic + 1],
      cz = positions[ic + 2];
    vol6 +=
      ax * (by * cz - bz * cy) +
      ay * (bz * cx - bx * cz) +
      az * (bx * cy - by * cx);
  }
  if (vol6 < 0) {
    for (let i = 0; i < indices.length; i += 3) {
      const tmp = indices[i + 1];
      indices[i + 1] = indices[i + 2];
      indices[i + 2] = tmp;
    }
  }
  return indices;
}

/**
 * Lofts a closed 2D cross-section profile along a 3D spline with end caps.
 * Cross-section vertices are specified in local (right, up) coordinates relative to frame.
 */
function loftProfileAlongPath(
  points: Vec3[],
  profiles: Array<Array<[number, number]>>,
  preferredRight: Vec3,
): MeshData {
  const ringCount = points.length;
  const profileLen = profiles[0].length;
  const posArr: number[] = [];
  const uvArr: number[] = [];
  const idxArr: number[] = [];

  for (let i = 0; i < ringCount; i++) {
    const p = points[i];
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(ringCount - 1, i + 1)];
    const tangent = vNorm(vSub(next, prev));

    // Stable frame: right perpendicular to tangent, binormal = tangent x right
    let right = preferredRight;
    const dotRT = right.x * tangent.x + right.y * tangent.y + right.z * tangent.z;
    if (Math.abs(dotRT) > 0.92) {
      right = { x: 0, y: 0, z: 1 };
    }
    const binormal = vNorm(vCross(tangent, right));
    const orthoRight = vNorm(vCross(binormal, tangent));

    const vCoord = ringCount > 1 ? i / (ringCount - 1) : 0;
    const ringProfile = profiles[i];

    for (let k = 0; k < profileLen; k++) {
      const [rx, ry] = ringProfile[k];
      posArr.push(
        p.x + orthoRight.x * rx + binormal.x * ry,
        p.y + orthoRight.y * rx + binormal.y * ry,
        p.z + orthoRight.z * rx + binormal.z * ry,
      );
      uvArr.push(k / profileLen, vCoord);
    }
  }

  for (let i = 0; i < ringCount - 1; i++) {
    const r0 = i * profileLen;
    const r1 = (i + 1) * profileLen;
    for (let k = 0; k < profileLen; k++) {
      const kNext = (k + 1) % profileLen;
      const a = r0 + k;
      const b = r0 + kNext;
      const c = r1 + k;
      const d = r1 + kNext;
      idxArr.push(a, c, b);
      idxArr.push(b, c, d);
    }
  }

  // Start cap
  const startCenterIdx = posArr.length / 3;
  posArr.push(points[0].x, points[0].y, points[0].z);
  uvArr.push(0.5, 0);
  for (let k = 0; k < profileLen; k++) {
    const kNext = (k + 1) % profileLen;
    idxArr.push(startCenterIdx, k, kNext);
  }

  // End cap
  const endCenterIdx = posArr.length / 3;
  const lastP = points[ringCount - 1];
  posArr.push(lastP.x, lastP.y, lastP.z);
  uvArr.push(0.5, 1);
  const lastRing = (ringCount - 1) * profileLen;
  for (let k = 0; k < profileLen; k++) {
    const kNext = (k + 1) % profileLen;
    idxArr.push(endCenterIdx, lastRing + kNext, lastRing + k);
  }

  const positions = new Float32Array(posArr);
  const uvs = new Float32Array(uvArr);
  const indices = ensureOutwardWinding(positions, new Uint32Array(idxArr));
  const normals = computeVertexNormals(positions, indices);
  return { positions, normals, uvs, indices };
}

/**
 * Generates a tapered cylinder/strut between two 3D points (great for bowstrings, web struts, rails).
 */
export function buildStrutMeshData(
  a: Vec3,
  b: Vec3,
  radiusA: number,
  radiusB: number,
  sides = 8,
): MeshData {
  const dir = vSub(b, a);
  const len = Math.hypot(dir.x, dir.y, dir.z);
  if (len < 1e-6) {
    return buildStrutMeshData(a, { x: a.x, y: a.y + 0.005, z: a.z }, radiusA, radiusB, sides);
  }
  const t = vNorm(dir);
  const upRef = Math.abs(t.y) > 0.9 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 };
  const u = vNorm(vCross(t, upRef));
  const v = vNorm(vCross(t, u));

  const ringProfile = (r: number): Array<[number, number]> => {
    const pts: Array<[number, number]> = [];
    for (let i = 0; i < sides; i++) {
      const ang = (i / sides) * Math.PI * 2;
      pts.push([Math.cos(ang) * r, Math.sin(ang) * r]);
    }
    return pts;
  };

  // Build directly with explicit orthogonal frame (u, v)
  const posArr: number[] = [];
  const uvArr: number[] = [];
  const idxArr: number[] = [];
  const ends: Array<{ p: Vec3; r: number; vTex: number }> = [
    { p: a, r: radiusA, vTex: 0 },
    { p: b, r: radiusB, vTex: 1 },
  ];
  for (const end of ends) {
    const prof = ringProfile(end.r);
    for (let i = 0; i < sides; i++) {
      const [px, py] = prof[i];
      posArr.push(
        end.p.x + u.x * px + v.x * py,
        end.p.y + u.y * px + v.y * py,
        end.p.z + u.z * px + v.z * py,
      );
      uvArr.push(i / sides, end.vTex);
    }
  }
  for (let i = 0; i < sides; i++) {
    const iNext = (i + 1) % sides;
    const p0 = i;
    const p1 = iNext;
    const p2 = sides + i;
    const p3 = sides + iNext;
    idxArr.push(p0, p2, p1);
    idxArr.push(p1, p2, p3);
  }
  const startCenter = posArr.length / 3;
  posArr.push(a.x, a.y, a.z);
  uvArr.push(0.5, 0);
  for (let i = 0; i < sides; i++) {
    idxArr.push(startCenter, i, (i + 1) % sides);
  }
  const endCenter = posArr.length / 3;
  posArr.push(b.x, b.y, b.z);
  uvArr.push(0.5, 1);
  for (let i = 0; i < sides; i++) {
    idxArr.push(endCenter, sides + ((i + 1) % sides), sides + i);
  }

  const positions = new Float32Array(posArr);
  const uvs = new Float32Array(uvArr);
  const indices = ensureOutwardWinding(positions, new Uint32Array(idxArr));
  const normals = computeVertexNormals(positions, indices);
  return { positions, normals, uvs, indices };
}

/**
 * Evaluates a point along a Quincy bow limb spline (t in [0, 1] from riser collar to limb tip).
 * side = +1 (upper / right limb) or -1 (lower / left limb).
 */
export function evaluateBowLimbPoint(
  t: number,
  side: 1 | -1,
  bow: QuincyBowGeometryParams,
  archetype: QuincyBowArchetype,
  tierOffset = 0,
): Vec3 {
  const halfSpan = bow.height * 0.5;
  const asymFactor = side === 1 ? 1 + bow.asymmetry * 0.55 : 1 - bow.asymmetry * 0.55;
  const reach = halfSpan * clamp(asymFactor, 0.45, 1.55);
  const depth = bow.arcDepth;
  const reflex = bow.recurveTip;
  const riserStart = 0.08 * bow.riserScale;

  // Smooth rooted spread for multi-tier limbs: strictly 0 at t=0 (riser socket) so tiers NEVER float detached!
  const tierSpread = tierOffset === 0 ? 0 : tierOffset * Math.sin(Math.min(1, t) * Math.PI * 0.86);

  // Crossbow limbs sweep horizontally along +/-X and back along -Z
  if (archetype === 'crossbow') {
    const xPos = side * (0.068 * bow.riserScale + t * (reach - 0.055));
    const zBack =
      0.16 -
      Math.pow(t, 1.55) * depth +
      Math.sin(t * Math.PI) * 0.055 +
      Math.pow(t, 3.2) * reflex * 0.22;
    const yTier = tierSpread * 0.052;
    return { x: xPos, y: yTier, z: zBack };
  }

  // Standard vertical bow limbs (Y = span, Z = forward/+back depth)
  const yStart = side * riserStart;
  const ySpan = reach - riserStart;
  let y = yStart + side * t * ySpan;
  let z = 0;

  if (archetype === 'kojaku') {
    const shoulder = Math.sin(t * Math.PI * 0.85) * depth * 0.28;
    const sweep = -Math.pow(t, 1.65) * depth;
    const tipFlare = Math.pow(Math.max(0, t - 0.62) / 0.38, 2.0) * reflex * 0.34;
    z = 0.075 + shoulder + sweep + tipFlare + tierSpread * 0.078;
  } else if (archetype === 'ginrei') {
    const facet = t < 0.45 ? t / 0.45 : 1 - (t - 0.45) / 0.55;
    const arcZ =
      0.13 + facet * depth * 0.22 - Math.pow(t, 1.45) * depth * 0.88 + Math.pow(t, 3.0) * reflex * 0.26;
    z = arcZ + tierSpread * 0.075;
  } else if (archetype === 'letzt_stil') {
    const wingPush = Math.sin(t * Math.PI * 0.72) * depth * 0.42;
    const sweepBack = -Math.pow(t, 1.8) * depth * 0.92;
    const tipCurl = Math.pow(Math.max(0, t - 0.55) / 0.45, 2.2) * reflex * 0.4;
    y = yStart + side * (Math.pow(t, 0.92) * ySpan);
    z = 0.095 + wingPush + sweepBack + tipCurl + tierSpread * 0.09;
  } else if (archetype === 'sternritter_recurve') {
    const knee = Math.sin(t * Math.PI * 0.92) * depth * 0.22;
    const pullback = -Math.pow(t, 1.5) * depth;
    const reflexCurve = Math.pow(Math.max(0, t - 0.6) / 0.4, 1.9) * reflex * 0.42;
    z = 0.07 + knee + pullback + reflexCurve + tierSpread * 0.072;
  } else if (archetype === 'seraph_longbow') {
    const sCurve = Math.sin(t * Math.PI * 1.15) * depth * 0.26;
    const pullback = -Math.pow(t, 1.65) * depth * 0.95;
    const finial = Math.pow(Math.max(0, t - 0.68) / 0.32, 2.0) * reflex * 0.48;
    z = 0.085 + sCurve + pullback + finial + tierSpread * 0.088;
  } else if (archetype === 'twin_crescent') {
    const theta = t * Math.PI * 0.56;
    y = yStart + side * Math.sin(theta) * ySpan * 1.04;
    z = 0.13 - (1 - Math.cos(theta)) * depth * 1.12 + Math.pow(t, 2.8) * reflex * 0.24 + tierSpread * 0.095;
  } else {
    // cannon_bow: Siege Rail-Bow
    const railForward = Math.sin(Math.min(1, t * 1.6) * Math.PI * 0.5) * depth * 0.38;
    const forkBack = -Math.pow(Math.max(0, t - 0.25) / 0.75, 1.45) * depth * 0.95;
    const flare = Math.pow(t, 3.0) * reflex * 0.28;
    z = 0.11 + railForward + forkBack + flare + tierSpread * 0.075;
  }

  return { x: 0, y, z };
}

/**
 * Returns the exact 3D coordinates of the upper and lower bowstring nock anchor tips.
 */
export function getBowNockTips(params: ResolvedQuincyParams): { upper: Vec3; lower: Vec3 } {
  const upper = evaluateBowLimbPoint(0.95, 1, params.bow, params.archetype, 0);
  const lower = evaluateBowLimbPoint(0.95, -1, params.bow, params.archetype, 0);
  return { upper, lower };
}

/**
 * Builds a single faceted anime bow limb (diamond/bladed hex cross-section that tapers to a razor energy finial).
 */
function buildSingleLimb(
  side: 1 | -1,
  bow: QuincyBowGeometryParams,
  archetype: QuincyBowArchetype,
  tierOffset: number,
  widthScale: number,
  lengthFraction = 1.0,
): MeshData {
  const segs = 28;
  const points: Vec3[] = [];
  const profiles: Array<Array<[number, number]>> = [];

  for (let i = 0; i <= segs; i++) {
    const rawT = i / segs;
    const t = rawT * lengthFraction;
    const p = evaluateBowLimbPoint(t, side, bow, archetype, tierOffset);
    points.push(p);

    // Sleek, cohesive silhouette profile modulated by archetype & limbStyle
    let widthProfile = 1.0;
    if (archetype === 'letzt_stil') {
      widthProfile = 0.48 + Math.sin(rawT * Math.PI * 0.76) * 1.05 * (side === 1 ? 1.12 : 0.86);
      if (rawT > 0.78) widthProfile *= 1 - ((rawT - 0.78) / 0.22) * 0.94;
    } else if (archetype === 'kojaku' || archetype === 'seraph_longbow') {
      widthProfile = 0.45 + Math.sin(rawT * Math.PI * 0.84) * 0.84;
      if (rawT > 0.82) widthProfile *= 1 - ((rawT - 0.82) / 0.18) * 0.93;
    } else if (archetype === 'cannon_bow') {
      widthProfile = 0.78 + Math.sin(rawT * Math.PI) * 0.36;
      if (rawT > 0.86) widthProfile *= 1 - ((rawT - 0.86) / 0.14) * 0.8;
    } else {
      widthProfile = 0.52 + Math.sin(rawT * Math.PI * 0.86) * 0.68;
      if (rawT > 0.84) widthProfile *= 1 - ((rawT - 0.84) / 0.16) * 0.92;
    }

    // Apply Limb Craft Style silhouette modulation
    if (bow.limbStyle === 'gothic') {
      // Stepped architectural shoulders at 35% and 66%
      if (rawT > 0.28 && rawT < 0.44) {
        widthProfile += Math.sin(((rawT - 0.28) / 0.16) * Math.PI) * 0.28;
      }
      if (rawT > 0.56 && rawT < 0.72) {
        widthProfile += Math.sin(((rawT - 0.56) / 0.16) * Math.PI) * 0.36;
      }
    } else if (bow.limbStyle === 'winged') {
      // Sweeping winged blade flare toward upper mid-limb
      widthProfile *= 0.88 + Math.sin(Math.pow(rawT, 0.85) * Math.PI) * 0.38;
    } else if (bow.limbStyle === 'lattice') {
      // Sleeker slim primary rails so the open truss interior shines cleanly
      widthProfile *= 0.62;
    } else {
      // sleek: subtle iconic Kojaku shoulder accent around 58%
      if (rawT > 0.52 && rawT < 0.68) {
        widthProfile += Math.sin(((rawT - 0.52) / 0.16) * Math.PI) * 0.22;
      }
    }

    const w = Math.max(0.003, bow.limbWidth * widthProfile * widthScale);
    const th = Math.max(0.0025, bow.limbThickness * (0.48 + 0.52 * (1 - rawT * 0.72)));

    const halfTh = th * 0.5;
    const frontW = w * 0.6;
    const backW = w * 0.4;

    // Sharp beveled anime blade-diamond cross-section
    profiles.push([
      [0, frontW],
      [halfTh, frontW * 0.26],
      [halfTh * 0.82, -backW * 0.34],
      [0, -backW],
      [-halfTh * 0.82, -backW * 0.34],
      [-halfTh, frontW * 0.26],
    ]);
  }

  const preferredRight = archetype === 'crossbow' ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
  return loftProfileAlongPath(points, profiles, preferredRight);
}

/**
 * Builds sculpted tip finials (barbed / forked / star_crest) mounted cleanly at each limb tip.
 */
function buildTipFinial(
  side: 1 | -1,
  bow: QuincyBowGeometryParams,
  archetype: QuincyBowArchetype,
): MeshData | null {
  if (bow.tipFinial === 'razor') return null;

  const pBase = evaluateBowLimbPoint(0.88, side, bow, archetype, 0);
  const pTip = evaluateBowLimbPoint(0.99, side, bow, archetype, 0);
  const tan = vNorm(vSub(pTip, pBase));
  const parts: MeshData[] = [];
  const scale = clamp(bow.height * 0.085, 0.075, 0.155);

  if (bow.tipFinial === 'barbed') {
    // Swept backward gothic hook-barb emerging smoothly from the tip
    const barbStart = evaluateBowLimbPoint(0.92, side, bow, archetype, 0);
    const barbTip: Vec3 =
      archetype === 'crossbow'
        ? { x: barbStart.x - side * scale * 0.55, y: 0, z: barbStart.z + scale * 0.95 }
        : { x: 0, y: barbStart.y - side * scale * 0.55, z: barbStart.z + scale * 0.88 };
    parts.push(buildStrutMeshData(barbStart, barbTip, 0.012, 0.0025, 6));
    parts.push(buildStrutMeshData(pTip, barbTip, 0.008, 0.0025, 6));
  } else if (bow.tipFinial === 'forked') {
    // Twin flared energy fork prongs framing the bowstring nock
    const spreadDir: Vec3 =
      archetype === 'crossbow' ? { x: 0, y: 0, z: 1 } : { x: 0, y: 0, z: 1 };
    const pSplit = evaluateBowLimbPoint(0.86, side, bow, archetype, 0);
    for (const dir of [-1, 1] as const) {
      const tipFork: Vec3 = {
        x: pSplit.x + tan.x * scale * 1.45 + spreadDir.x * dir * scale * 0.45,
        y: pSplit.y + tan.y * scale * 1.45 + spreadDir.y * dir * scale * 0.45,
        z: pSplit.z + tan.z * scale * 1.45 + spreadDir.z * dir * scale * 0.48,
      };
      parts.push(buildStrutMeshData(pSplit, tipFork, 0.011, 0.0025, 6));
    }
  } else if (bow.tipFinial === 'star_crest') {
    // Crisp 4-point Quincy star crystal mounted right at the limb tip
    const star = buildQuincyCrossMeshData('classic_cross', scale * 0.52, 0.012);
    if (star) {
      // Translate star to pTip and orient along YZ plane (for vertical bows) or XZ plane (for crossbow)
      const movedPos = new Float32Array(star.positions.length);
      for (let i = 0; i < star.positions.length; i += 3) {
        const lx = star.positions[i];
        const ly = star.positions[i + 1];
        const lz = star.positions[i + 2];
        if (archetype === 'crossbow') {
          movedPos[i] = pTip.x + lx;
          movedPos[i + 1] = pTip.y + lz;
          movedPos[i + 2] = pTip.z + ly;
        } else {
          movedPos[i] = pTip.x + lz;
          movedPos[i + 1] = pTip.y + ly;
          movedPos[i + 2] = pTip.z + lx;
        }
      }
      const normals = computeVertexNormals(movedPos, star.indices);
      parts.push({ positions: movedPos, normals, uvs: star.uvs, indices: star.indices });
    }
  }

  return parts.length > 0 ? mergeMeshData(parts) : null;
}

/**
 * Builds the primary Bow Limbs MeshData (including rooted multi-tier splits, limb craft styles,
 * tip finials, Ginrei spider-web lattice, Letzt Stil energy plume fins, and Crossbow twin rail).
 */
export function buildBowLimbsMeshData(params: ResolvedQuincyParams): MeshData {
  const { bow, archetype } = params;
  const parts: MeshData[] = [];

  // Primary upper (+1) and lower (-1) limbs
  parts.push(buildSingleLimb(1, bow, archetype, 0, 1.0, 1.0));
  parts.push(buildSingleLimb(-1, bow, archetype, 0, 1.0, 1.0));

  // Secondary/Tertiary parallel limb tiers — rooted cleanly at t=0 + tied with sleek bridge struts!
  if (bow.limbSplits >= 2) {
    parts.push(buildSingleLimb(1, bow, archetype, 1.0, 0.52, 0.88));
    parts.push(buildSingleLimb(-1, bow, archetype, 1.0, 0.52, 0.88));
    for (const side of [1, -1] as const) {
      for (const f of [0.34, 0.64]) {
        const a = evaluateBowLimbPoint(f, side, bow, archetype, 0);
        const b = evaluateBowLimbPoint(f * 0.92, side, bow, archetype, 1.0);
        parts.push(buildStrutMeshData(a, b, 0.007, 0.006, 6));
      }
    }
  }
  if (bow.limbSplits >= 3) {
    parts.push(buildSingleLimb(1, bow, archetype, -0.92, 0.44, 0.78));
    parts.push(buildSingleLimb(-1, bow, archetype, -0.92, 0.44, 0.78));
    for (const side of [1, -1] as const) {
      const a = evaluateBowLimbPoint(0.42, side, bow, archetype, 0);
      const b = evaluateBowLimbPoint(0.38, side, bow, archetype, -0.92);
      parts.push(buildStrutMeshData(a, b, 0.0065, 0.0055, 6));
    }
  }

  // Limb Craft Style sculptural accents
  if (bow.limbStyle === 'lattice') {
    // Open hollow inner truss rail + diagonal cross-struts along both limbs
    for (const side of [1, -1] as const) {
      parts.push(buildSingleLimb(side, bow, archetype, 0.88, 0.44, 0.92));
      const trussSteps = 5;
      for (let i = 0; i < trussSteps; i++) {
        const t0 = 0.14 + (i / trussSteps) * 0.7;
        const t1 = 0.14 + ((i + 1) / trussSteps) * 0.7;
        const inner0 = evaluateBowLimbPoint(t0, side, bow, archetype, 0);
        const outer0 = evaluateBowLimbPoint(t0, side, bow, archetype, 0.88);
        const inner1 = evaluateBowLimbPoint(t1, side, bow, archetype, 0);
        parts.push(buildStrutMeshData(inner0, outer0, 0.0055, 0.0055, 6));
        parts.push(buildStrutMeshData(outer0, inner1, 0.005, 0.005, 6));
      }
    }
  } else if (bow.limbStyle === 'winged' && archetype !== 'crossbow') {
    // Sweeping sculpted anime wing-feather crest vanes along both limbs
    for (const side of [1, -1] as const) {
      const finCount = archetype === 'letzt_stil' && side === 1 ? 3 : 2;
      for (let k = 0; k < finCount; k++) {
        const f0 = 0.24 + k * 0.2;
        const f1 = Math.min(0.9, f0 + 0.22);
        const p0 = evaluateBowLimbPoint(f0, side, bow, archetype, 0);
        const pMid = evaluateBowLimbPoint((f0 + f1) * 0.5, side, bow, archetype, 0);
        const p1 = evaluateBowLimbPoint(f1, side, bow, archetype, 0);
        const finPts: Vec3[] = [
          { x: 0, y: p0.y, z: p0.z + 0.01 },
          { x: 0, y: pMid.y + side * 0.042, z: pMid.z + 0.088 - k * 0.012 },
          { x: 0, y: p1.y + side * 0.072, z: p1.z + 0.032 },
        ];
        const finProfs: Array<Array<[number, number]>> = [
          [
            [0, 0.022],
            [0.007, 0],
            [0, -0.014],
            [-0.007, 0],
          ],
          [
            [0, 0.038 - k * 0.005],
            [0.0085, 0],
            [0, -0.018],
            [-0.0085, 0],
          ],
          [
            [0, 0.002],
            [0.002, 0],
            [0, -0.002],
            [-0.002, 0],
          ],
        ];
        parts.push(loftProfileAlongPath(finPts, finProfs, { x: 1, y: 0, z: 0 }));
      }
    }
  } else if (bow.limbStyle === 'gothic') {
    // Crisp Wandenreich decorative limb collar bands at 36% and 64%
    for (const side of [1, -1] as const) {
      for (const frac of [0.36, 0.64]) {
        const pa = evaluateBowLimbPoint(frac - 0.025, side, bow, archetype, 0);
        const pb = evaluateBowLimbPoint(frac + 0.025, side, bow, archetype, 0);
        parts.push(buildStrutMeshData(pa, pb, bow.limbWidth * 0.34, bow.limbWidth * 0.3, 6));
      }
    }
  }

  // Tip Finials on both limb tips
  const upperFinial = buildTipFinial(1, bow, archetype);
  const lowerFinial = buildTipFinial(-1, bow, archetype);
  if (upperFinial) parts.push(upperFinial);
  if (lowerFinial) parts.push(lowerFinial);

  // Ginrei Kojaku signature spider-web radial spokes & concentric energy web ribs!
  if (archetype === 'ginrei') {
    const webCenter: Vec3 = { x: 0, y: 0, z: 0.04 };
    const spokeFractions = [0.24, 0.54, 0.84];
    const upperNodes: Vec3[] = [];
    const lowerNodes: Vec3[] = [];

    for (const frac of spokeFractions) {
      const pu = evaluateBowLimbPoint(frac, 1, bow, archetype, 0);
      const pl = evaluateBowLimbPoint(frac, -1, bow, archetype, 0);
      upperNodes.push(pu);
      lowerNodes.push(pl);
      parts.push(buildStrutMeshData(webCenter, pu, 0.0075, 0.0055, 6));
      parts.push(buildStrutMeshData(webCenter, pl, 0.0075, 0.0055, 6));
    }
    const forwardTip: Vec3 = { x: 0, y: 0, z: 0.14 + bow.arcDepth * 0.72 };
    parts.push(buildStrutMeshData(webCenter, forwardTip, 0.011, 0.0045, 6));
    parts.push(buildStrutMeshData(forwardTip, upperNodes[1], 0.006, 0.006, 6));
    parts.push(buildStrutMeshData(forwardTip, lowerNodes[1], 0.006, 0.006, 6));
    parts.push(buildStrutMeshData(upperNodes[0], lowerNodes[0], 0.005, 0.005, 6));
    for (const frac of [0.42, 0.74]) {
      const uMid: Vec3 = {
        x: 0,
        y: upperNodes[1].y * frac,
        z: webCenter.z + (upperNodes[1].z - webCenter.z) * frac,
      };
      const fMid: Vec3 = {
        x: 0,
        y: 0,
        z: webCenter.z + (forwardTip.z - webCenter.z) * frac,
      };
      const lMid: Vec3 = {
        x: 0,
        y: lowerNodes[1].y * frac,
        z: webCenter.z + (lowerNodes[1].z - webCenter.z) * frac,
      };
      parts.push(buildStrutMeshData(uMid, fMid, 0.0048, 0.0048, 6));
      parts.push(buildStrutMeshData(fMid, lMid, 0.0048, 0.0048, 6));
    }
  }

  // Crossbow forward sculpted twin guide-rail barrel
  if (archetype === 'crossbow') {
    const railLen = 0.4 + bow.arcDepth * 0.58;
    const stockBack = -Math.max(0.28, bow.drawPull + 0.08);
    parts.push(
      buildStrutMeshData({ x: 0.02, y: 0.016, z: stockBack }, { x: 0.016, y: 0.016, z: railLen }, 0.009, 0.008, 6),
    );
    parts.push(
      buildStrutMeshData({ x: -0.02, y: 0.016, z: stockBack }, { x: -0.016, y: 0.016, z: railLen }, 0.009, 0.008, 6),
    );
    // Forward sight yoke bridge
    parts.push(
      buildStrutMeshData(
        { x: -0.048, y: 0.018, z: railLen * 0.86 },
        { x: 0.048, y: 0.018, z: railLen * 0.86 },
        0.0075,
        0.0075,
        6,
      ),
    );
  }

  // Siege Rail-Bow parallel accelerator inner forks
  if (archetype === 'cannon_bow') {
    const uMid = evaluateBowLimbPoint(0.42, 1, bow, archetype, 0);
    const lMid = evaluateBowLimbPoint(0.42, -1, bow, archetype, 0);
    const railZ = 0.24 + bow.arcDepth * 0.62;
    parts.push(buildStrutMeshData(uMid, { x: 0, y: 0.085, z: railZ }, 0.015, 0.0075, 6));
    parts.push(buildStrutMeshData(lMid, { x: 0, y: -0.085, z: railZ }, 0.015, 0.0075, 6));
  }

  return mergeMeshData(parts);
}

/**
 * Builds the central Bow Riser & Grip Handle strictly centered at (0, 0, 0).
 * Sculpted to join cleanly into both limbs at t=0 with zero gaps or stray geometry.
 */
export function buildBowRiserMeshData(params: ResolvedQuincyParams): {
  grip: MeshData;
  frame: MeshData;
} {
  const { bow, riser, archetype } = params;
  const rs = bow.riserScale;

  // 1. Ergonomic Grip Core strictly centered at (0, 0, 0)
  const gripParts: MeshData[] = [];
  if (archetype === 'crossbow') {
    // Sleek ergonomic pistol grip extending cleanly downward from (0, 0, 0)
    gripParts.push(
      buildStrutMeshData({ x: 0, y: 0.015, z: 0.02 }, { x: 0, y: -0.145 * rs, z: -0.055 }, 0.02 * rs, 0.017 * rs, 10),
    );
  } else if (riser.gripStyle === 'crystal_core') {
    // Faceted bipyramid spirit crystal core at (0, 0, 0)
    gripParts.push(
      buildStrutMeshData({ x: 0, y: 0, z: 0 }, { x: 0, y: 0.105 * rs, z: 0.012 }, 0.028 * rs, 0.008 * rs, 6),
    );
    gripParts.push(
      buildStrutMeshData({ x: 0, y: 0, z: 0 }, { x: 0, y: -0.105 * rs, z: 0.012 }, 0.028 * rs, 0.008 * rs, 6),
    );
  } else {
    // Clean, iconic vertical handle (Sanrei Glove / Wrapped / Armored) strictly centered at (0, 0, 0)
    gripParts.push(
      buildStrutMeshData({ x: 0, y: -0.098 * rs, z: 0 }, { x: 0, y: 0.098 * rs, z: 0 }, 0.019 * rs, 0.019 * rs, 10),
    );
    // Subtle top & bottom grip end-caps
    gripParts.push(
      buildStrutMeshData({ x: 0, y: 0.088 * rs, z: 0 }, { x: 0, y: 0.108 * rs, z: 0.008 }, 0.023 * rs, 0.021 * rs, 8),
    );
    gripParts.push(
      buildStrutMeshData({ x: 0, y: -0.088 * rs, z: 0 }, { x: 0, y: -0.108 * rs, z: 0.008 }, 0.023 * rs, 0.021 * rs, 8),
    );
  }

  // 2. Sculpted Riser Sight-Window & Limb Socket Collars
  const frameParts: MeshData[] = [];
  if (archetype === 'crossbow') {
    // Sleek beveled arbalest receiver & rear stock
    const stockPts: Vec3[] = [
      { x: 0, y: -0.006, z: -0.32 * rs },
      { x: 0, y: 0.002, z: -0.06 * rs },
      { x: 0, y: 0.006, z: 0.16 },
      { x: 0, y: 0.008, z: 0.24 * rs },
    ];
    const stockProfs: Array<Array<[number, number]>> = [
      [
        [0, 0.028 * rs],
        [0.018 * rs, 0],
        [0, -0.036 * rs],
        [-0.018 * rs, 0],
      ],
      [
        [0, 0.022 * rs],
        [0.026 * rs, 0],
        [0, -0.022 * rs],
        [-0.026 * rs, 0],
      ],
      [
        [0, 0.024 * rs],
        [0.034 * rs, 0],
        [0, -0.022 * rs],
        [-0.034 * rs, 0],
      ],
      [
        [0, 0.016 * rs],
        [0.022 * rs, 0],
        [0, -0.014 * rs],
        [-0.022 * rs, 0],
      ],
    ];
    frameParts.push(loftProfileAlongPath(stockPts, stockProfs, { x: 1, y: 0, z: 0 }));
    // Clean prod yoke collar embracing left & right limbs seamlessly
    const leftRoot = evaluateBowLimbPoint(0.04, -1, bow, archetype, 0);
    const rightRoot = evaluateBowLimbPoint(0.04, 1, bow, archetype, 0);
    frameParts.push(buildStrutMeshData(leftRoot, rightRoot, 0.024 * rs, 0.024 * rs, 8));
  } else {
    // Upper and lower tapered socket ferrules seamlessly embracing the limbs at t=0..0.06
    const upperRoot = evaluateBowLimbPoint(0.05, 1, bow, archetype, 0);
    const lowerRoot = evaluateBowLimbPoint(0.05, -1, bow, archetype, 0);
    frameParts.push(
      buildStrutMeshData({ x: 0, y: 0.075 * rs, z: 0.008 }, upperRoot, 0.024 * rs, 0.02 * rs, 8),
    );
    frameParts.push(
      buildStrutMeshData({ x: 0, y: -0.075 * rs, z: 0.008 }, lowerRoot, 0.024 * rs, 0.02 * rs, 8),
    );

    // Sculpted forward sight-crest arch framing the front of the hand cleanly
    const archZ = (riser.gripStyle === 'armored_riser' ? 0.115 : 0.088) * rs;
    const archPts: Vec3[] = [
      { x: 0, y: -0.105 * rs, z: 0.018 },
      { x: 0, y: -0.058 * rs, z: archZ },
      { x: 0, y: 0, z: archZ + 0.018 * rs },
      { x: 0, y: 0.058 * rs, z: archZ },
      { x: 0, y: 0.105 * rs, z: 0.018 },
    ];
    const rW = (riser.gripStyle === 'armored_riser' ? 0.02 : 0.013) * rs;
    const rT = (riser.gripStyle === 'armored_riser' ? 0.018 : 0.011) * rs;
    const archProfiles = archPts.map((_, idx) => {
      const s = idx === 2 ? 1.18 : 0.9;
      return [
        [0, rW * s],
        [rT * s, 0],
        [0, -rW * s],
        [-rT * s, 0],
      ] as Array<[number, number]>;
    });
    frameParts.push(loftProfileAlongPath(archPts, archProfiles, { x: 1, y: 0, z: 0 }));

    // Armored riser crisp symmetrical wing cheek-guards
    if (riser.gripStyle === 'armored_riser') {
      for (const sx of [-1, 1]) {
        frameParts.push(
          buildStrutMeshData(
            { x: sx * 0.026 * rs, y: -0.075 * rs, z: 0.022 },
            { x: sx * 0.026 * rs, y: 0.075 * rs, z: 0.052 * rs },
            0.01 * rs,
            0.01 * rs,
            6,
          ),
        );
      }
    }
  }

  return {
    grip: mergeMeshData(gripParts),
    frame: mergeMeshData(frameParts),
  };
}

/**
 * Builds a crisp 3D beveled Quincy Cross / Star Emblem (for the bow riser or Vollständig sigils).
 * Oriented in the XY plane facing +Z by default.
 */
export function buildQuincyCrossMeshData(
  style: QuincyCrossStyle,
  radius: number,
  thickness: number,
): MeshData | null {
  if (style === 'none') return null;

  const parts: MeshData[] = [];
  const halfT = thickness * 0.5;

  const buildStarRay = (angleRad: number, outerR: number, baseW: number, flared = false): MeshData => {
    const cos = Math.cos(angleRad);
    const sin = Math.sin(angleRad);
    const px = -sin;
    const py = cos;

    const tip: Vec3 = { x: cos * outerR, y: sin * outerR, z: 0 };
    const midR = flared ? outerR * 0.72 : outerR * 0.34;
    const midW = flared ? baseW * 1.45 : baseW;

    const pLeft: Vec3 = { x: cos * midR + px * midW, y: sin * midR + py * midW, z: 0 };
    const pRight: Vec3 = { x: cos * midR - px * midW, y: sin * midR - py * midW, z: 0 };
    const frontCenter: Vec3 = { x: 0, y: 0, z: halfT };
    const backCenter: Vec3 = { x: 0, y: 0, z: -halfT };

    const verts: Vec3[] = [frontCenter, backCenter, tip, pLeft, pRight];
    const pos = new Float32Array(verts.length * 3);
    const uvs = new Float32Array(verts.length * 2);
    verts.forEach((v, i) => {
      pos[i * 3] = v.x;
      pos[i * 3 + 1] = v.y;
      pos[i * 3 + 2] = v.z;
      uvs[i * 2] = 0.5 + v.x / (outerR * 2);
      uvs[i * 2 + 1] = 0.5 + v.y / (outerR * 2);
    });
    // 6 triangles enclosing beveled diamond spike
    const idx = ensureOutwardWinding(
      pos,
      new Uint32Array([
        0, 3, 2,
        0, 2, 4,
        1, 2, 3,
        1, 4, 2,
        0, 4, 3,
        1, 3, 4,
      ]),
    );
    const normals = computeVertexNormals(pos, idx);
    return { positions: pos, normals, uvs, indices: idx };
  };

  if (style === 'classic_cross') {
    // 4-point classic Uryu Quincy Cross (vertical beam slightly taller)
    parts.push(buildStarRay(Math.PI * 0.5, radius * 1.15, radius * 0.22));
    parts.push(buildStarRay(-Math.PI * 0.5, radius * 1.15, radius * 0.22));
    parts.push(buildStarRay(0, radius * 0.92, radius * 0.2));
    parts.push(buildStarRay(Math.PI, radius * 0.92, radius * 0.2));
  } else if (style === 'pentacle') {
    // 5-point Ginrei Kojaku star cross
    for (let i = 0; i < 5; i++) {
      const a = Math.PI * 0.5 + (i / 5) * Math.PI * 2;
      parts.push(buildStarRay(a, radius, radius * 0.19));
    }
  } else if (style === 'sternritter_hex') {
    // 6-point Wandenreich Sternritter star
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * 0.5 + (i / 6) * Math.PI * 2;
      parts.push(buildStarRay(a, i % 2 === 0 ? radius * 1.08 : radius * 0.88, radius * 0.17));
    }
  } else if (style === 'maltese') {
    // 4-arm flared imperial German/Quincy cross
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      parts.push(buildStarRay(a, radius, radius * 0.26, true));
    }
  } else {
    // sunburst: 8-point radiant Vollständig star
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      parts.push(buildStarRay(a, i % 2 === 0 ? radius * 1.12 : radius * 0.72, radius * 0.15));
    }
  }

  return mergeMeshData(parts);
}

/**
 * Builds the luminous Reishi Bowstring(s) connecting upper & lower limb tips cleanly through the drawn nock.
 */
export function buildBowstringMeshData(params: ResolvedQuincyParams): MeshData {
  const { upper, lower } = getBowNockTips(params);
  const drawZ = Math.min(upper.z, lower.z) - params.bow.drawPull;
  const nock: Vec3 = {
    x: 0,
    y: params.archetype === 'crossbow' ? 0.016 : (upper.y + lower.y) * 0.5,
    z: drawZ,
  };

  const parts: MeshData[] = [];
  const baseRadius = params.form === 'vollstandig' ? 0.0055 : 0.0042;

  parts.push(buildStrutMeshData(upper, nock, baseRadius, baseRadius * 1.1, 6));
  parts.push(buildStrutMeshData(nock, lower, baseRadius * 1.1, baseRadius, 6));

  if (params.dualBowstrings) {
    const spread = params.archetype === 'crossbow' ? 0.022 : 0.026;
    const upper2 = evaluateBowLimbPoint(0.84, 1, params.bow, params.archetype, params.bow.limbSplits >= 2 ? 1.0 : 0);
    const lower2 = evaluateBowLimbPoint(0.84, -1, params.bow, params.archetype, params.bow.limbSplits >= 2 ? 1.0 : 0);
    const nock2: Vec3 = { x: 0, y: nock.y, z: nock.z + spread };
    parts.push(buildStrutMeshData(upper2, nock2, baseRadius * 0.72, baseRadius * 0.78, 6));
    parts.push(buildStrutMeshData(nock2, lower2, baseRadius * 0.78, baseRadius * 0.72, 6));
  }

  return mergeMeshData(parts);
}

/**
 * Builds a single glowing Heilig Pfeil spirit arrow oriented along +Z from zStart to zEnd.
 */
function buildSingleArrow(
  zStart: number,
  length: number,
  shaftR: number,
  headLen: number,
  headWidth: number,
  yOffset = 0,
  xOffset = 0,
  pitchRad = 0,
  yawRad = 0,
): MeshData {
  const parts: MeshData[] = [];
  const dir: Vec3 = vNorm({
    x: Math.sin(yawRad) * Math.cos(pitchRad),
    y: Math.sin(pitchRad),
    z: Math.cos(yawRad) * Math.cos(pitchRad),
  });
  const right = vNorm(vCross({ x: 0, y: 1, z: 0 }, dir));
  const up = vNorm(vCross(dir, right));

  const ptAt = (s: number, rx = 0, ry = 0): Vec3 => ({
    x: xOffset + dir.x * s + right.x * rx + up.x * ry,
    y: yOffset + dir.y * s + right.y * rx + up.y * ry,
    z: zStart + dir.z * s + right.z * rx + up.z * ry,
  });

  // Tapered energy shaft
  const shaftEnd = length - headLen * 0.65;
  parts.push(buildStrutMeshData(ptAt(0), ptAt(shaftEnd), shaftR * 0.85, shaftR * 1.15, 8));

  // Crisp 4-blade faceted diamond arrowhead
  const base = ptAt(shaftEnd - headLen * 0.25);
  const mid = ptAt(shaftEnd + headLen * 0.15);
  const tip = ptAt(length);
  const fPts = [base, mid, tip];
  const fProfs: Array<Array<[number, number]>> = [
    [
      [0, shaftR],
      [shaftR, 0],
      [0, -shaftR],
      [-shaftR, 0],
    ],
    [
      [0, headWidth],
      [headWidth * 0.45, 0],
      [0, -headWidth],
      [-headWidth * 0.45, 0],
    ],
    [
      [0, 0.0015],
      [0.0015, 0],
      [0, -0.0015],
      [-0.0015, 0],
    ],
  ];
  parts.push(loftProfileAlongPath(fPts, fProfs, right));

  // 4 glowing spirit fletching vanes near the nock
  const vaneLen = Math.min(0.18, length * 0.16);
  const vaneH = headWidth * 0.82;
  for (let f = 0; f < 4; f++) {
    const a = (f / 4) * Math.PI * 2 + Math.PI * 0.25;
    const vx = Math.cos(a) * vaneH;
    const vy = Math.sin(a) * vaneH;
    parts.push(buildStrutMeshData(ptAt(0.02), ptAt(0.02 + vaneLen, vx, vy), 0.003, 0.005, 5));
    parts.push(buildStrutMeshData(ptAt(0.02 + vaneLen, vx, vy), ptAt(0.04 + vaneLen * 1.25), 0.005, 0.0025, 5));
  }

  return mergeMeshData(parts);
}

/**
 * Builds the nocked Quincy Spirit Arrow assembly (`heilig_pfeil`, `broadhead`, `licht_regen`,
 * `seele_schneider`, or `lance`). Returns null when `arrowStyle === 'none'`.
 */
export function buildArrowMeshData(params: ResolvedQuincyParams): MeshData | null {
  if (params.arrowStyle === 'none') return null;

  const { upper, lower } = getBowNockTips(params);
  const drawZ = Math.min(upper.z, lower.z) - params.bow.drawPull;
  const nockY = params.archetype === 'crossbow' ? 0.04 : (upper.y + lower.y) * 0.5;
  const baseLen = Math.max(0.88, params.bow.arcDepth + params.bow.drawPull + 0.56);

  if (params.arrowStyle === 'heilig_pfeil') {
    return buildSingleArrow(drawZ, baseLen, 0.009, 0.16, 0.036, nockY);
  }

  if (params.arrowStyle === 'broadhead') {
    const main = buildSingleArrow(drawZ, baseLen * 1.05, 0.011, 0.22, 0.068, nockY);
    // Swept dual Sternritter barbs
    const barbZ = drawZ + baseLen * 1.05 - 0.16;
    const b1 = buildStrutMeshData(
      { x: 0, y: nockY, z: barbZ + 0.06 },
      { x: 0, y: nockY + 0.082, z: barbZ - 0.09 },
      0.011,
      0.003,
      6,
    );
    const b2 = buildStrutMeshData(
      { x: 0, y: nockY, z: barbZ + 0.06 },
      { x: 0, y: nockY - 0.082, z: barbZ - 0.09 },
      0.011,
      0.003,
      6,
    );
    return mergeMeshData([main, b1, b2]);
  }

  if (params.arrowStyle === 'licht_regen') {
    // 5 fanned spirit arrows radiating from the bowstring!
    const parts: MeshData[] = [];
    const pitches = [-0.22, -0.11, 0, 0.11, 0.22];
    for (let i = 0; i < pitches.length; i++) {
      const p = pitches[i];
      const lenScale = 1 - Math.abs(p) * 0.35;
      if (params.archetype === 'crossbow') {
        parts.push(buildSingleArrow(drawZ, baseLen * lenScale, 0.0075, 0.13, 0.028, nockY, 0, 0, p));
      } else {
        parts.push(buildSingleArrow(drawZ, baseLen * lenScale, 0.0075, 0.13, 0.028, nockY + p * 0.14, 0, p, 0));
      }
    }
    return mergeMeshData(parts);
  }

  if (params.arrowStyle === 'seele_schneider') {
    // Iconic Quincy Seele Schneider sword-arrow: sleek cylinder hilt + flared collar + wide vibrating Reishi sword blade!
    const parts: MeshData[] = [];
    const hiltLen = 0.24;
    const bladeLen = baseLen * 0.92;
    parts.push(buildStrutMeshData({ x: 0, y: nockY, z: drawZ }, { x: 0, y: nockY, z: drawZ + hiltLen }, 0.015, 0.017, 10));
    // Emitter collar ring
    parts.push(
      buildStrutMeshData(
        { x: 0, y: nockY, z: drawZ + hiltLen - 0.02 },
        { x: 0, y: nockY, z: drawZ + hiltLen + 0.045 },
        0.032,
        0.026,
        8,
      ),
    );
    // Broad vibrating energy blade loft along +Z
    const bladePts: Vec3[] = [
      { x: 0, y: nockY, z: drawZ + hiltLen + 0.03 },
      { x: 0, y: nockY, z: drawZ + hiltLen + bladeLen * 0.45 },
      { x: 0, y: nockY, z: drawZ + hiltLen + bladeLen * 0.84 },
      { x: 0, y: nockY, z: drawZ + hiltLen + bladeLen },
    ];
    const bladeProfs: Array<Array<[number, number]>> = [
      [
        [0, 0.036],
        [0.01, 0],
        [0, -0.036],
        [-0.01, 0],
      ],
      [
        [0, 0.044],
        [0.011, 0],
        [0, -0.044],
        [-0.011, 0],
      ],
      [
        [0, 0.034],
        [0.008, 0],
        [0, -0.034],
        [-0.008, 0],
      ],
      [
        [0, 0.002],
        [0.002, 0],
        [0, -0.002],
        [-0.002, 0],
      ],
    ];
    parts.push(loftProfileAlongPath(bladePts, bladeProfs, { x: 1, y: 0, z: 0 }));
    return mergeMeshData(parts);
  }

  // lance: Oversized Vollständig Heilig Pfeil Spirit Lance
  const lanceLen = baseLen * 1.24;
  const main = buildSingleArrow(drawZ - 0.06, lanceLen, 0.016, 0.32, 0.075, nockY);
  // Twin energy stabilizer rings along the lance shaft
  const ringZ1 = drawZ + lanceLen * 0.45;
  const ringZ2 = drawZ + lanceLen * 0.62;
  const r1 = buildStrutMeshData({ x: 0, y: nockY, z: ringZ1 - 0.02 }, { x: 0, y: nockY, z: ringZ1 + 0.02 }, 0.042, 0.042, 10);
  const r2 = buildStrutMeshData({ x: 0, y: nockY, z: ringZ2 - 0.02 }, { x: 0, y: nockY, z: ringZ2 + 0.02 }, 0.052, 0.052, 10);
  return mergeMeshData([main, r1, r2]);
}

/**
 * Builds a crisp, hollow geometric Vollständig Heiligenschein halo crown
 * (slender concentric sacred rings + open star polygon + piercing Quincy star rays).
 */
export function buildVollstandigHaloMeshData(params: ResolvedQuincyParams): MeshData | null {
  if (!params.modifiers.heiligenscheinHalo) return null;

  const r = params.modifiers.haloSize;
  const parts: MeshData[] = [];
  const segs = 32;
  const ringTube = Math.max(0.0055, r * 0.022);

  // Outer radiant ring
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2;
    const a1 = ((i + 1) / segs) * Math.PI * 2;
    parts.push(
      buildStrutMeshData(
        { x: Math.cos(a0) * r, y: Math.sin(a0) * r, z: 0 },
        { x: Math.cos(a1) * r, y: Math.sin(a1) * r, z: 0 },
        ringTube,
        ringTube,
        6,
      ),
    );
  }

  // Inner open geometric star polygon (pentagram / hexagram / octagram based on Quincy Cross)
  const pts =
    params.riser.crossStyle === 'pentacle'
      ? 5
      : params.riser.crossStyle === 'sunburst'
        ? 8
        : params.riser.crossStyle === 'sternritter_hex'
          ? 6
          : 5;
  const starR = r * 0.94;
  const step = pts === 5 ? 2 : pts === 8 ? 3 : 2;
  for (let i = 0; i < pts; i++) {
    const a0 = Math.PI * 0.5 + (i / pts) * Math.PI * 2;
    const a1 = Math.PI * 0.5 + (((i + step) % pts) / pts) * Math.PI * 2;
    parts.push(
      buildStrutMeshData(
        { x: Math.cos(a0) * starR, y: Math.sin(a0) * starR, z: 0 },
        { x: Math.cos(a1) * starR, y: Math.sin(a1) * starR, z: 0 },
        ringTube * 0.72,
        ringTube * 0.72,
        6,
      ),
    );
  }

  // Crisp needle rays piercing past the outer ring at cardinal star points
  for (let i = 0; i < pts; i++) {
    const a = Math.PI * 0.5 + (i / pts) * Math.PI * 2;
    const pIn: Vec3 = { x: Math.cos(a) * (r * 0.76), y: Math.sin(a) * (r * 0.76), z: 0 };
    const pOut: Vec3 = { x: Math.cos(a) * (r * 1.32), y: Math.sin(a) * (r * 1.32), z: 0 };
    parts.push(buildStrutMeshData(pIn, pOut, ringTube * 1.35, ringTube * 0.25, 6));
  }

  return mergeMeshData(parts);
}

/**
 * Builds dramatic Vollständig Reishi Wings fanning gracefully outward along +/-X behind the bow.
 */
export function buildVollstandigWingsMeshData(params: ResolvedQuincyParams): MeshData | null {
  const style = params.modifiers.wingStyle;
  if (style === 'none') return null;

  const span = params.modifiers.wingSpan;
  const parts: MeshData[] = [];
  const rearZ = -Math.max(0.28, params.bow.arcDepth * 0.48);

  for (const side of [-1, 1] as const) {
    if (style === 'reishi_feathers') {
      // 6 layered soaring angelic Reishi feathers fanning broadly outward along +/-X
      const featherCount = 6;
      for (let i = 0; i < featherCount; i++) {
        const f = i / (featherCount - 1);
        const fLen = span * (0.6 + (1 - Math.abs(f - 0.28)) * 0.52);
        const angleUp = 0.72 - f * 1.05;
        const xSpread = side * (0.16 + f * 0.06);
        const baseZ = rearZ - f * 0.035;

        const pts: Vec3[] = [];
        const profs: Array<Array<[number, number]>> = [];
        for (let s = 0; s <= 10; s++) {
          const t = s / 10;
          const x = xSpread + side * Math.cos(angleUp * 0.35) * t * fLen * 0.88;
          const y = 0.14 + Math.sin(angleUp) * t * fLen * 0.86 + Math.sin(t * Math.PI) * 0.16;
          const z = baseZ - Math.pow(t, 1.4) * fLen * 0.28;
          pts.push({ x, y, z });

          const w = (0.044 + Math.sin(t * Math.PI * 0.85) * 0.056) * (1 - t * 0.78);
          const th = 0.008 * (1 - t * 0.6);
          profs.push([
            [0, w],
            [th, 0],
            [0, -w * 0.62],
            [-th, 0],
          ]);
        }
        parts.push(loftProfileAlongPath(pts, profs, { x: 0, y: 0, z: 1 }));
      }
    } else if (style === 'energy_blades') {
      const bladeCount = 5;
      for (let i = 0; i < bladeCount; i++) {
        const f = i / (bladeCount - 1);
        const bLen = span * (0.58 + (1 - f * 0.36) * 0.52);
        const start: Vec3 = { x: side * (0.18 + i * 0.045), y: 0.28 - f * 0.44, z: rearZ - i * 0.025 };
        const mid: Vec3 = { x: start.x + side * bLen * 0.56, y: start.y + (0.26 - f * 0.32), z: start.z - bLen * 0.18 };
        const tip: Vec3 = { x: start.x + side * bLen * 0.96, y: start.y + (0.44 - f * 0.56), z: start.z - bLen * 0.38 };
        const profs: Array<Array<[number, number]>> = [
          [
            [0, 0.018],
            [0.006, 0],
            [0, -0.018],
            [-0.006, 0],
          ],
          [
            [0, 0.062],
            [0.011, 0],
            [0, -0.042],
            [-0.011, 0],
          ],
          [
            [0, 0.002],
            [0.002, 0],
            [0, -0.002],
            [-0.002, 0],
          ],
        ];
        parts.push(loftProfileAlongPath([start, mid, tip], profs, { x: 0, y: 0, z: 1 }));
      }
    } else if (style === 'seraph_ribs') {
      for (let i = 0; i < 4; i++) {
        const f = i / 3;
        const pts: Vec3[] = [];
        const profs: Array<Array<[number, number]>> = [];
        for (let s = 0; s <= 12; s++) {
          const t = s / 12;
          const x = side * (0.14 + Math.sin(t * Math.PI * 0.72) * span * (0.64 + f * 0.34));
          const y = -0.1 + f * 0.22 + t * span * (0.92 - f * 0.22) - Math.pow(t, 2.6) * 0.24;
          const z = rearZ - t * span * 0.28;
          pts.push({ x, y, z });
          const r = 0.016 * (1 - t * 0.65);
          profs.push([
            [0, r * 1.4],
            [r, 0],
            [0, -r * 1.4],
            [-r, 0],
          ]);
        }
        parts.push(loftProfileAlongPath(pts, profs, { x: 0, y: 0, z: 1 }));
      }
    } else {
      const hub: Vec3 = { x: side * 0.14, y: 0.08, z: rearZ };
      const tips: Vec3[] = [];
      for (let i = 0; i < 5; i++) {
        const a = 0.92 - i * 0.44;
        const len = span * (0.68 + (i === 1 || i === 2 ? 0.35 : 0.05));
        const tip: Vec3 = {
          x: hub.x + side * Math.cos(a) * len * 0.9,
          y: hub.y + Math.sin(a) * len * 0.88,
          z: hub.z - len * 0.25,
        };
        tips.push(tip);
        parts.push(buildStrutMeshData(hub, tip, 0.012, 0.004, 6));
      }
      for (let i = 0; i < tips.length - 1; i++) {
        for (const ring of [0.45, 0.8]) {
          const pA: Vec3 = {
            x: hub.x + (tips[i].x - hub.x) * ring,
            y: hub.y + (tips[i].y - hub.y) * ring,
            z: hub.z + (tips[i].z - hub.z) * ring,
          };
          const pB: Vec3 = {
            x: hub.x + (tips[i + 1].x - hub.x) * ring,
            y: hub.y + (tips[i + 1].y - hub.y) * ring,
            z: hub.z + (tips[i + 1].z - hub.z) * ring,
          };
          parts.push(buildStrutMeshData(pA, pB, 0.007, 0.007, 6));
        }
      }
    }
  }

  return mergeMeshData(parts);
}

/**
 * Computes deterministic viewport HUD metrics for a Quincy Bow assembly.
 */
export function computeQuincyMetrics(
  params: ResolvedQuincyParams,
  meshes: Array<MeshData | null>,
): WeaponMetrics {
  let vertexCount = 0;
  let triangleCount = 0;
  for (const m of meshes) {
    if (!m) continue;
    vertexCount += m.positions.length / 3;
    triangleCount += m.indices.length / 3;
  }
  return {
    totalLengthMeters: params.bow.height,
    bladeLengthMeters: params.bow.arcDepth + params.bow.drawPull,
    hiltLengthMeters: 0.22 * params.bow.riserScale,
    maxWidthMeters: Math.max(params.bow.limbWidth, params.bow.arcDepth),
    vertexCount: Math.round(vertexCount),
    triangleCount: Math.round(triangleCount),
  };
}
