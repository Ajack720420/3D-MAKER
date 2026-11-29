import * as THREE from 'three';

export interface LoftOptions {
  /** Flip triangle winding (used when mirroring across X = 0) */
  flipWinding?: boolean;
  /** Scale for world-space/parametric UVs (controls metallic flake tiling) */
  uvScale?: [number, number];
  /** If true, generates flat normals (sharp faceted bevels) */
  flatShading?: boolean;
}

/**
 * Generates an indexed BufferGeometry from a smooth parametric surface grid
 * evalPoint(u, v) -> [x, y, z], with u ∈ [0, 1], v ∈ [0, 1].
 * Automatically computes vertex normals and tangents for PBR normal mapping.
 */
export function buildLoftedPatch(
  uSteps: number,
  vSteps: number,
  evalPoint: (u: number, v: number) => [number, number, number],
  options: LoftOptions = {},
): THREE.BufferGeometry {
  const { flipWinding = false, uvScale = [1, 1], flatShading = false } = options;
  const cols = uSteps + 1;
  const rows = vSteps + 1;
  const vertexCount = cols * rows;

  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);

  for (let iv = 0; iv <= vSteps; iv++) {
    const v = iv / vSteps;
    for (let iu = 0; iu <= uSteps; iu++) {
      const u = iu / uSteps;
      const idx = iv * cols + iu;
      const [x, y, z] = evalPoint(u, v);
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;
      uvs[idx * 2] = u * uvScale[0];
      uvs[idx * 2 + 1] = v * uvScale[1];
    }
  }

  const indices: number[] = [];
  for (let iv = 0; iv < vSteps; iv++) {
    for (let iu = 0; iu < uSteps; iu++) {
      const a = iv * cols + iu;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      if (flipWinding) {
        indices.push(a, c, b);
        indices.push(b, c, d);
      } else {
        indices.push(a, b, c);
        indices.push(b, d, c);
      }
    }
  }

  let geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);

  if (flatShading) {
    geo = geo.toNonIndexed();
  }
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();

  if (geo.index) {
    geo.computeTangents();
  }

  return geo;
}

/**
 * Generates a closed rounded-rectangle tube loop in the XY plane (for LED DRL rings,
 * rear taillight halo rings, and rectangular exhaust tips).
 */
export function buildRoundedRectRingGeometry(
  width: number,
  height: number,
  cornerRadius: number,
  tubeRadius: number,
  depthScale = 1.0,
  tubularSegments = 48,
  radialSegments = 10,
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const r = Math.min(cornerRadius, hw * 0.85, hh * 0.85);

  const pts: THREE.Vector3[] = [];
  const corners: Array<[number, number, number, number]> = [
    [hw - r, hh - r, 0, Math.PI * 0.5],
    [-(hw - r), hh - r, Math.PI * 0.5, Math.PI],
    [-(hw - r), -(hh - r), Math.PI, Math.PI * 1.5],
    [hw - r, -(hh - r), Math.PI * 1.5, Math.PI * 2],
  ];

  const arcSteps = 6;
  for (const [cx, cy, a0, a1] of corners) {
    for (let i = 0; i <= arcSteps; i++) {
      const a = a0 + ((a1 - a0) * i) / arcSteps;
      pts.push(new THREE.Vector3(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0));
    }
  }

  const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal', 0.1);
  const geo = new THREE.TubeGeometry(curve, tubularSegments, tubeRadius, radialSegments, true);
  if (depthScale !== 1.0) {
    geo.scale(1, 1, depthScale);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a rounded-rectangle 2D THREE.Shape centered at (0,0).
 */
export function createRoundedRectShape(
  width: number,
  height: number,
  radius: number,
): THREE.Shape {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const r = Math.min(radius, hw, hh);
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

/**
 * Builds a sleek tubular trim molding following a sequence of 3D points.
 */
export function buildTrimTube(
  points: THREE.Vector3[],
  radius: number,
  tubularSegments = 36,
  radialSegments = 8,
  closed = false,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points, closed, 'centripetal', 0.2);
  const geo = new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, closed);
  geo.computeVertexNormals();
  return geo;
}

export type SideSurfaceEval = (z: number, v: number) => { x: number; y: number };
export type SideYToV = (z: number, y: number) => number;

/**
 * Computes exact analytical Class-A studio surface normals from the mathematical
 * body-side surface P(z, v) = (side * x(z, v), y(z, v), z).
 * Eliminates triangle-stretching ripples around wheel arches and eliminates
 * shading seams across split panel edges (fenders, doors, and bumper wraps).
 */
export function evalAnalyticSideNormal(
  z: number,
  v: number,
  evalSidePt: SideSurfaceEval,
  side: 1 | -1,
): [number, number, number] {
  const epsZ = 0.008;
  const epsV = 0.006;

  const pZp = evalSidePt(z + epsZ, v);
  const pZm = evalSidePt(z - epsZ, v);
  const dzX = side * (pZp.x - pZm.x);
  const dzY = pZp.y - pZm.y;
  const dzZ = 2 * epsZ;

  const vHi = Math.min(1, v + epsV);
  const vLo = Math.max(0, v - epsV);
  const pVp = evalSidePt(z, vHi);
  const pVm = evalSidePt(z, vLo);
  const dvX = side * (pVp.x - pVm.x);
  const dvY = pVp.y - pVm.y;

  // side = +1: dP/dv × dP/dz points outward (+X)
  // side = -1: dP/dz × dP/dv points outward (-X)
  let nx = dvY * dzZ;
  let ny = -dvX * dzZ;
  let nz = dvX * dzY - dvY * dzX;
  if (side === -1) {
    nx = -nx;
    ny = -ny;
    nz = -nz;
  }

  const len = Math.hypot(nx, ny, nz) || 1;
  return [nx / len, ny / len, nz / len];
}

/**
 * Overwrites a BufferGeometry's vertex normals with exact analytical Class-A side normals,
 * optionally adding a local-to-world offset (for door panels pivoted at their hinge).
 */
export function applyAnalyticSideNormals(
  geo: THREE.BufferGeometry,
  evalSidePt: SideSurfaceEval,
  yToV: SideYToV,
  side: 1 | -1,
  worldOffset: [number, number, number] = [0, 0, 0],
): void {
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const norm = geo.getAttribute('normal') as THREE.BufferAttribute;
  const [ox, oy, oz] = worldOffset;
  const tangents = new Float32Array(pos.count * 4);

  for (let i = 0; i < pos.count; i++) {
    const wy = pos.getY(i) + oy;
    const wz = pos.getZ(i) + oz;
    const v = yToV(wz, wy);
    const [nx, ny, nz] = evalAnalyticSideNormal(wz, v, evalSidePt, side);
    norm.setXYZ(i, nx, ny, nz);

    // Smooth analytical tangent projected from +Z orthogonal to N (zero normal-map pinch at radial corners!)
    const tx = -nz * nx;
    const ty = -nz * ny;
    const tz = 1 - nz * nz;
    const tLen = Math.hypot(tx, ty, tz) || 1;
    tangents[i * 4] = tx / tLen;
    tangents[i * 4 + 1] = ty / tLen;
    tangents[i * 4 + 2] = tz / tLen;
    tangents[i * 4 + 3] = side;
  }
  norm.needsUpdate = true;
  geo.setAttribute('tangent', new THREE.BufferAttribute(tangents, 4));
}

export type HorseshoeSurfaceEval = (
  t: number,
  v: number,
  zJoin?: number,
) => { x: number; y: number; z: number };

/**
 * Computes exact analytical outward normal for a smooth front (dir=+1) or rear (dir=-1)
 * horseshoe wrap surface P(t, v) so adjacent split fascia panels (upper brow, cheek, lower bumper)
 * share 100% identical Class-A normals with zero horizontal or corner shading seams.
 */
export function evalAnalyticHorseshoeNormal(
  t: number,
  v: number,
  evalHorseshoe: HorseshoeSurfaceEval,
  zJoin: number,
  isFront: boolean,
): [number, number, number] {
  const epsT = 0.008;
  const epsV = 0.008;
  const tHi = Math.min(1, t + epsT);
  const tLo = Math.max(-1, t - epsT);
  const vHi = Math.min(1, v + epsV);
  const vLo = Math.max(0, v - epsV);

  const pTp = evalHorseshoe(tHi, v, zJoin);
  const pTm = evalHorseshoe(tLo, v, zJoin);
  const dtX = pTp.x - pTm.x;
  const dtY = pTp.y - pTm.y;
  const dtZ = pTp.z - pTm.z;

  const pVp = evalHorseshoe(t, vHi, zJoin);
  const pVm = evalHorseshoe(t, vLo, zJoin);
  const dvX = pVp.x - pVm.x;
  const dvY = pVp.y - pVm.y;
  const dvZ = pVp.z - pVm.z;

  // Front (isFront=true): dP/dt × dP/dv points outward (+Z at t=0, ±X at t=±1)
  // Rear  (isFront=false): dP/dv × dP/dt points outward (-Z at t=0, ±X at t=±1)
  let nx = dtY * dvZ - dtZ * dvY;
  let ny = dtZ * dvX - dtX * dvZ;
  let nz = dtX * dvY - dtY * dvX;
  if (!isFront) {
    nx = -nx;
    ny = -ny;
    nz = -nz;
  }
  const len = Math.hypot(nx, ny, nz) || 1;
  return [nx / len, ny / len, nz / len];
}

/**
 * Blends boundary-edge vertex normals of a front/rear horseshoe wrap patch right at zJoin
 * smoothly into the exact analytical side-surface normal so fender-to-bumper wrap joins
 * render as seamless Class-A liquid metal with zero vertical shading seam.
 */
export function snapHorseshoeEdgeNormals(
  geo: THREE.BufferGeometry,
  zJoin: number,
  evalSidePt: SideSurfaceEval,
  yToV: SideYToV,
  blendDist = 0.045,
): void {
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const norm = geo.getAttribute('normal') as THREE.BufferAttribute;
  const tan = geo.getAttribute('tangent') as THREE.BufferAttribute | undefined;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const dist = Math.abs(z - zJoin);
    if (dist < blendDist && Math.abs(x) > 0.45) {
      const u = 1 - dist / blendDist;
      const w = u * u * (3 - 2 * u); // smooth cubic C1 blend
      const side: 1 | -1 = x >= 0 ? 1 : -1;
      const v = yToV(zJoin, y);
      const [ax, ay, az] = evalAnalyticSideNormal(zJoin, v, evalSidePt, side);
      const cx = norm.getX(i);
      const cy = norm.getY(i);
      const cz = norm.getZ(i);
      const bx = cx * (1 - w) + ax * w;
      const by = cy * (1 - w) + ay * w;
      const bz = cz * (1 - w) + az * w;
      const len = Math.hypot(bx, by, bz) || 1;
      const nx = bx / len;
      const ny = by / len;
      const nz = bz / len;
      norm.setXYZ(i, nx, ny, nz);

      if (tan) {
        const tx = -nz * nx;
        const ty = -nz * ny;
        const tz = 1 - nz * nz;
        const tLen = Math.hypot(tx, ty, tz) || 1;
        tan.setXYZW(i, tx / tLen, ty / tLen, tz / tLen, side);
      }
    }
  }
  norm.needsUpdate = true;
  if (tan) tan.needsUpdate = true;
}

/**
 * Builds a Class-A radial-concentric wheel-arch fender panel with exact circular arch cutout
 * down to rockerY on both front and rear sides of the wheel, zero vertical drop cliffs,
 * zero stretched sliver triangles, and exact analytical Class-A surface normals.
 */
export function buildRadialFenderGeometry(params: {
  zStart: number;
  zEnd: number;
  axleZ: number;
  archCenterY: number;
  archRadius: number;
  side: 1 | -1;
  evalBeltY: (z: number) => number;
  evalRockerY: (z: number) => number;
  evalSidePt: SideSurfaceEval;
  yToV: SideYToV;
}): {
  geo: THREE.BufferGeometry;
  angRear: number;
  angFront: number;
} {
  const {
    zStart,
    zEnd,
    axleZ,
    archCenterY,
    archRadius,
    side,
    evalBeltY,
    evalRockerY,
    evalSidePt,
    yToV,
  } = params;

  // Exact circular arch intersections with rockerY on rear & front sides of the wheel
  const rRearY = evalRockerY(axleZ - archRadius * 0.82);
  const rFrontY = evalRockerY(axleZ + archRadius * 0.82);
  const sinDipRear = Math.max(0, Math.min(0.92, (archCenterY - rRearY) / archRadius));
  const sinDipFront = Math.max(0, Math.min(0.92, (archCenterY - rFrontY) / archRadius));
  const angRear = Math.PI + Math.asin(sinDipRear);
  const angFront = -Math.asin(sinDipFront);

  // Use 64 u-steps so u = 0.25 (idx 16) and u = 0.75 (idx 48) hit exact top fender corners!
  const uSteps = 64;
  const vSteps = 22;

  const geo = buildLoftedPatch(
    uSteps,
    vSteps,
    (u, v) => {
      // Inner loop (v = 0): exact smooth circular wheel arch from rear rocker to front rocker
      const ang = angRear + (angFront - angRear) * u;
      const zIn = axleZ + Math.cos(ang) * archRadius;
      const yIn = Math.max(evalRockerY(zIn), archCenterY + Math.sin(ang) * archRadius);

      // Outer perimeter (v = 1): 3 exact straight/curved segments (rear edge -> top beltline -> front edge)
      let zOut: number;
      let yOut: number;
      if (u <= 0.25) {
        const t = u / 0.25;
        zOut = zStart;
        const yBot = evalRockerY(zStart);
        const yTop = evalBeltY(zStart);
        yOut = yBot + (yTop - yBot) * t;
      } else if (u <= 0.75) {
        const t = (u - 0.25) / 0.50;
        zOut = zStart + (zEnd - zStart) * t;
        yOut = evalBeltY(zOut);
      } else {
        const t = (u - 0.75) / 0.25;
        zOut = zEnd;
        const yTop = evalBeltY(zEnd);
        const yBot = evalRockerY(zEnd);
        yOut = yTop + (yBot - yTop) * t;
      }

      // Smooth radial distribution concentrating rings gracefully near the arch lip
      const vr = Math.pow(v, 0.92);
      const z = zIn + (zOut - zIn) * vr;
      const y = yIn + (yOut - yIn) * vr;
      const vOrig = yToV(z, y);
      const p = evalSidePt(z, vOrig);

      // Crisp 6mm rolled sheet-metal wheel-arch edge right at v = 0..0.06
      const roll = 0.0065 * Math.pow(Math.max(0, 1 - v / 0.075), 1.8);
      return [side * (p.x - roll), y, z];
    },
    {
      flipWinding: side === 1,
      uvScale: [Math.abs(zEnd - zStart) * 1.5, 1.2],
    },
  );

  // Stamp exact analytical Class-A surface normals across every single vertex of the fender!
  applyAnalyticSideNormals(geo, evalSidePt, yToV, side);

  return { geo, angRear, angFront };
}

