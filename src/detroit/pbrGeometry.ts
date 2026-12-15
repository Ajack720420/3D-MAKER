import * as THREE from 'three';

/**
 * Deterministic PRNG for organic geometry details (glass shards, contraband bricks, baggies).
 */
export function detroitPrng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Applies crisp tri-planar box UVs in meters (so wood grain, brushed metal, and concrete
 * never stretch awkwardly across bevels or extruded side walls).
 */
export function applyBoxPlanarUVs(
  geometry: THREE.BufferGeometry,
  uvMetersScale = 1.0,
): THREE.BufferGeometry {
  const pos = geometry.getAttribute('position');
  const norm = geometry.getAttribute('normal');
  if (!pos || !norm) return geometry;

  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));

    let u = 0;
    let v = 0;
    if (ny >= nx && ny >= nz) {
      u = x * uvMetersScale;
      v = z * uvMetersScale;
    } else if (nx >= ny && nx >= nz) {
      u = z * uvMetersScale;
      v = y * uvMetersScale;
    } else {
      u = x * uvMetersScale;
      v = y * uvMetersScale;
    }
    uvs[i * 2] = u + 0.5;
    uvs[i * 2 + 1] = v + 0.5;
  }

  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geometry;
}

/**
 * Maps UVs cleanly across [0..1] x [0..1] normalized to the geometry's bounding box
 * so printed signs, stickers, warning labels, LCDs, and cartons never crop or zoom.
 */
export function applyNormalizedFaceUVs(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  const pos = geometry.getAttribute('position');
  const norm = geometry.getAttribute('normal');
  if (!box || !pos || !norm) return geometry;

  const sx = Math.max(0.0001, box.max.x - box.min.x);
  const sy = Math.max(0.0001, box.max.y - box.min.y);
  const sz = Math.max(0.0001, box.max.z - box.min.z);

  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));

    let u = 0;
    let v = 0;
    if (ny >= nx && ny >= nz) {
      u = (x - box.min.x) / sx;
      v = 1 - (z - box.min.z) / sz;
    } else if (nx >= ny && nx >= nz) {
      u = (z - box.min.z) / sz;
      v = (y - box.min.y) / sy;
    } else {
      u = (x - box.min.x) / sx;
      v = (y - box.min.y) / sy;
    }
    uvs[i * 2] = u;
    uvs[i * 2 + 1] = v;
  }

  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geometry;
}

/**
 * Safely computes bounding box, bounding sphere, and tangents (when indexed).
 */
export function finalizePbrGeometry(
  geometry: THREE.BufferGeometry,
  uvMetersScale?: number,
  fitFaceUVs = false,
): THREE.BufferGeometry {
  geometry.computeVertexNormals();
  if (fitFaceUVs) {
    applyNormalizedFaceUVs(geometry);
  } else if (uvMetersScale !== undefined) {
    applyBoxPlanarUVs(geometry, uvMetersScale);
  }
  if (geometry.index && geometry.getAttribute('uv') && geometry.getAttribute('normal')) {
    geometry.computeTangents();
  }
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

/**
 * Creates a rounded 2D THREE.Shape centered at (0,0).
 */
export function createRoundedRectShape2D(
  width: number,
  height: number,
  radius: number,
): THREE.Shape {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const r = Math.max(0.0005, Math.min(radius, hw * 0.9, hh * 0.9));
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return shape;
}

/**
 * Builds a realistic beveled & corner-rounded solid block centered at (0,0,0)
 * with exact final dimensions [width, height, depth]. Nothing looks primal or razor-boxy.
 */
export function createChamferedBoxGeometry(
  width: number,
  height: number,
  depth: number,
  bevelRadius = 0.006,
  bevelSegments = 2,
  uvMetersScale = 1.6,
  fitFaceUVs = false,
): THREE.BufferGeometry {
  const safeBevel = Math.max(
    0.0004,
    Math.min(bevelRadius, width * 0.22, height * 0.22, depth * 0.22),
  );
  const innerW = Math.max(0.001, width - safeBevel * 2);
  const innerH = Math.max(0.001, height - safeBevel * 2);
  const innerD = Math.max(0.001, depth - safeBevel * 2);

  const shape = createRoundedRectShape2D(innerW, innerH, safeBevel * 1.25);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerD,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: safeBevel,
    bevelSize: safeBevel,
    bevelSegments,
    curveSegments: 10,
  });

  // Center strictly at (0, 0, 0)
  geo.translate(0, 0, -innerD * 0.5);
  return finalizePbrGeometry(geo, uvMetersScale, fitFaceUVs);
}

/**
 * Builds a beveled thin printed sign, label, sticker, or LCD faceplate with normalized [0..1] UVs.
 */
export function createBeveledDecalCardGeometry(
  width: number,
  height: number,
  thickness = 0.003,
  cornerRadius = 0.002,
): THREE.BufferGeometry {
  const bevel = Math.min(thickness * 0.24, 0.0012);
  const innerW = Math.max(0.004, width - bevel * 2);
  const innerH = Math.max(0.004, height - bevel * 2);
  const innerD = Math.max(0.0008, thickness - bevel * 2);
  const shape = createRoundedRectShape2D(innerW, innerH, cornerRadius);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerD,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 6,
  });
  geo.translate(0, 0, -innerD * 0.5);
  return finalizePbrGeometry(geo, 1.0, true);
}

/**
 * Builds a hollow mitered/beveled rectangular frame (for display vitrines, breaker bezels,
 * window mullions, cabinet fronts) centered at (0,0,0).
 */
export function createHollowBeveledFrameGeometry(
  outerW: number,
  outerH: number,
  depth: number,
  frameWidth: number,
  bevel = 0.004,
  cornerRadius = 0.008,
  uvMetersScale = 1.8,
): THREE.BufferGeometry {
  const safeBevel = Math.max(
    0.0004,
    Math.min(bevel, frameWidth * 0.28, depth * 0.28),
  );
  const oW = Math.max(0.01, outerW - safeBevel * 2);
  const oH = Math.max(0.01, outerH - safeBevel * 2);
  const iW = Math.max(0.005, outerW - frameWidth * 2 + safeBevel * 2);
  const iH = Math.max(0.005, outerH - frameWidth * 2 + safeBevel * 2);
  const innerD = Math.max(0.002, depth - safeBevel * 2);

  const outerShape = createRoundedRectShape2D(oW, oH, cornerRadius);
  const hw = iW * 0.5;
  const hh = iH * 0.5;
  const ir = Math.max(0.0005, Math.min(cornerRadius * 0.6, hw * 0.5, hh * 0.5));
  const hole = new THREE.Path();
  // Clockwise path for hole
  hole.moveTo(-hw + ir, -hh);
  hole.quadraticCurveTo(-hw, -hh, -hw, -hh + ir);
  hole.lineTo(-hw, hh - ir);
  hole.quadraticCurveTo(-hw, hh, -hw + ir, hh);
  hole.lineTo(hw - ir, hh);
  hole.quadraticCurveTo(hw, hh, hw, hh - ir);
  hole.lineTo(hw, -hh + ir);
  hole.quadraticCurveTo(hw, -hh, hw - ir, -hh);
  hole.lineTo(-hw + ir, -hh);
  outerShape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(outerShape, {
    depth: innerD,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: safeBevel,
    bevelSize: safeBevel,
    bevelSegments: 3,
    curveSegments: 10,
  });
  geo.translate(0, 0, -innerD * 0.5);
  return finalizePbrGeometry(geo, uvMetersScale);
}

/**
 * Builds a beveled thin glass or sign panel with clean ground/polished chamfered edges.
 */
export function createBeveledGlassPanelGeometry(
  width: number,
  height: number,
  thickness = 0.006,
  cornerRadius = 0.004,
): THREE.BufferGeometry {
  const bevel = Math.min(thickness * 0.25, 0.0015);
  const innerW = Math.max(0.004, width - bevel * 2);
  const innerH = Math.max(0.004, height - bevel * 2);
  const innerD = Math.max(0.001, thickness - bevel * 2);
  const shape = createRoundedRectShape2D(innerW, innerH, cornerRadius);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerD,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 6,
  });
  geo.translate(0, 0, -innerD * 0.5);
  return finalizePbrGeometry(geo, 1.0);
}

/**
 * Builds a U-shaped tubular handle (drawer pull, fridge bar handle, cabinet grab bar).
 */
export function createTubularHandleGeometry(
  span: number,
  standoff: number,
  tubeRadius = 0.006,
): THREE.BufferGeometry {
  const hs = span * 0.5;
  const r = Math.min(standoff * 0.55, hs * 0.45);
  const curve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-hs, 0, 0),
      new THREE.Vector3(-hs, 0, standoff - r * 0.35),
      new THREE.Vector3(-hs + r * 0.45, 0, standoff),
      new THREE.Vector3(0, 0, standoff),
      new THREE.Vector3(hs - r * 0.45, 0, standoff),
      new THREE.Vector3(hs, 0, standoff - r * 0.35),
      new THREE.Vector3(hs, 0, 0),
    ],
    false,
    'centripetal',
    0.25,
  );
  const geo = new THREE.TubeGeometry(curve, 28, tubeRadius, 10, false);
  return finalizePbrGeometry(geo);
}

/**
 * Builds a lathed cylinder with beveled top/bottom lips (for locks, vials, bottles, caps).
 */
export function createLathedBeveledCylinder(
  radius: number,
  height: number,
  lipBevel = 0.002,
  segments = 28,
): THREE.BufferGeometry {
  const b = Math.min(lipBevel, radius * 0.25, height * 0.2);
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radius - b, 0),
    new THREE.Vector2(radius, b),
    new THREE.Vector2(radius, height - b),
    new THREE.Vector2(radius - b, height),
    new THREE.Vector2(0, height),
  ];
  const geo = new THREE.LatheGeometry(pts, segments);
  return finalizePbrGeometry(geo);
}

/**
 * Builds an open-center hollow beveled ring/collar/neck (for bottle necks, bezel shrouds, hinge barrels).
 */
export function createHollowLathedCylinder(
  outerRadius: number,
  innerRadius: number,
  height: number,
  bevel = 0.0012,
  segments = 28,
): THREE.BufferGeometry {
  const b = Math.min(bevel, (outerRadius - innerRadius) * 0.35, height * 0.2);
  const pts = [
    new THREE.Vector2(innerRadius, 0),
    new THREE.Vector2(outerRadius - b, 0),
    new THREE.Vector2(outerRadius, b),
    new THREE.Vector2(outerRadius, height - b),
    new THREE.Vector2(outerRadius - b, height),
    new THREE.Vector2(innerRadius + b, height),
    new THREE.Vector2(innerRadius, height - b),
    new THREE.Vector2(innerRadius, b),
    new THREE.Vector2(innerRadius, 0),
  ];
  const geo = new THREE.LatheGeometry(pts, segments);
  return finalizePbrGeometry(geo);
}

/**
 * Builds a chamfered 6-sided hex bolt/nut fastener head seated on y=0.
 */
export function createHexBoltHeadGeometry(
  radius = 0.0045,
  height = 0.0035,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const x = Math.cos(a) * radius;
    const y = Math.sin(a) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const bevel = Math.min(radius * 0.18, height * 0.28);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.0005, height - bevel * 2),
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(0, bevel, 0);
  return finalizePbrGeometry(geo, 10.0);
}

/**
 * Builds a smooth curved insulated wire or armored flex conduit from 3D control points.
 */
export function createCurvedWireGeometry(
  points: Array<[number, number, number]>,
  radius = 0.003,
  tubularSegments = 20,
  radialSegments = 8,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
    false,
    'centripetal',
    0.35,
  );
  const geo = new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, false);
  return finalizePbrGeometry(geo, 4.0);
}

/**
 * Builds a true round brilliant-cut diamond (table, angled crown facets, girdle, pointed pavilion).
 */
export function createBrilliantGemGeometry(
  radius = 0.0036,
  height = 0.0042,
): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0, -height * 0.62),
    new THREE.Vector2(radius * 0.98, 0),
    new THREE.Vector2(radius, height * 0.08),
    new THREE.Vector2(radius * 0.64, height * 0.36),
    new THREE.Vector2(0, height * 0.36),
  ];
  const geo = new THREE.LatheGeometry(pts, 12);
  // Compute flat-faceted normals per triangle for crisp gem sparkle
  const nonIndexed = geo.toNonIndexed();
  nonIndexed.computeVertexNormals();
  nonIndexed.computeBoundingBox();
  nonIndexed.computeBoundingSphere();
  return nonIndexed;
}

/**
 * Builds a sharp jagged glass shard with beveled fracture edge for smashed display cases & storefronts.
 */
export function createGlassShardGeometry(
  seed: number,
  width = 0.075,
  length = 0.11,
  thickness = 0.005,
): THREE.BufferGeometry {
  const rand = detroitPrng(seed);
  const ptCount = 4 + Math.floor(rand() * 2); // 4 or 5 sided sharp polygon
  const shape = new THREE.Shape();
  for (let i = 0; i < ptCount; i++) {
    const angle = (i / ptCount) * Math.PI * 2 + (rand() - 0.5) * 0.45;
    const rx = (0.35 + rand() * 0.65) * width * 0.5;
    const ry = (0.35 + rand() * 0.65) * length * 0.5;
    const px = Math.cos(angle) * rx;
    const py = Math.sin(angle) * ry;
    if (i === 0) shape.moveTo(px, py);
    else shape.lineTo(px, py);
  }
  shape.closePath();

  const bevel = Math.min(thickness * 0.2, 0.0012);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.001, thickness - bevel * 2),
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments: 1,
  });
  geo.rotateX(-Math.PI * 0.5);
  return finalizePbrGeometry(geo, 4.0);
}

/**
 * Builds a jagged perimeter glass pane for smashed display cases or crash-and-grab windows.
 */
export function createJaggedPerimeterPaneGeometry(
  width: number,
  height: number,
  thickness: number,
  edgeSide: 'bottom' | 'top' | 'left' | 'right',
  seed: number,
): THREE.BufferGeometry {
  const rand = detroitPrng(seed);
  const hw = width * 0.5;
  const hh = height * 0.5;
  const shape = new THREE.Shape();
  const teeth = 7;

  if (edgeSide === 'bottom') {
    shape.moveTo(-hw, -hh);
    shape.lineTo(hw, -hh);
    shape.lineTo(hw, -hh + height * (0.14 + rand() * 0.16));
    for (let i = teeth - 1; i >= 1; i--) {
      const tx = -hw + (i / teeth) * width + (rand() - 0.5) * (width / teeth) * 0.35;
      const ty = -hh + height * (0.04 + rand() * 0.24);
      shape.lineTo(tx, ty);
    }
    shape.lineTo(-hw, -hh + height * (0.12 + rand() * 0.15));
    shape.closePath();
  } else if (edgeSide === 'top') {
    shape.moveTo(-hw, hh);
    shape.lineTo(hw, hh);
    shape.lineTo(hw, hh - height * (0.12 + rand() * 0.16));
    for (let i = teeth - 1; i >= 1; i--) {
      const tx = -hw + (i / teeth) * width + (rand() - 0.5) * (width / teeth) * 0.35;
      const ty = hh - height * (0.04 + rand() * 0.22);
      shape.lineTo(tx, ty);
    }
    shape.lineTo(-hw, hh - height * (0.14 + rand() * 0.16));
    shape.closePath();
  } else if (edgeSide === 'left') {
    const ySpan = height * 0.72;
    const hys = ySpan * 0.5;
    shape.moveTo(-hw, -hys);
    shape.lineTo(-hw, hys);
    shape.lineTo(-hw + width * (0.1 + rand() * 0.12), hys);
    for (let i = teeth - 1; i >= 1; i--) {
      const ty = -hys + (i / teeth) * ySpan + (rand() - 0.5) * (ySpan / teeth) * 0.32;
      const tx = -hw + width * (0.04 + rand() * 0.19);
      shape.lineTo(tx, ty);
    }
    shape.lineTo(-hw + width * (0.09 + rand() * 0.12), -hys);
    shape.closePath();
  } else {
    const ySpan = height * 0.72;
    const hys = ySpan * 0.5;
    shape.moveTo(hw, -hys);
    shape.lineTo(hw, hys);
    shape.lineTo(hw - width * (0.1 + rand() * 0.12), hys);
    for (let i = teeth - 1; i >= 1; i--) {
      const ty = -hys + (i / teeth) * ySpan + (rand() - 0.5) * (ySpan / teeth) * 0.32;
      const tx = hw - width * (0.04 + rand() * 0.19);
      shape.lineTo(tx, ty);
    }
    shape.lineTo(hw - width * (0.09 + rand() * 0.12), -hys);
    shape.closePath();
  }

  const bevel = Math.min(thickness * 0.2, 0.0012);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.001, thickness - bevel * 2),
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.7,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -(thickness - bevel * 2) * 0.5);
  return finalizePbrGeometry(geo, 1.5);
}

/**
 * Builds one seamless shattered perimeter glass pane with a jagged central hole (zero corner seams).
 */
export function createShatteredPaneWithHoleGeometry(
  width: number,
  height: number,
  thickness: number,
  seed: number,
): THREE.BufferGeometry {
  const rand = detroitPrng(seed);
  const hw = width * 0.5;
  const hh = height * 0.5;

  const outer = new THREE.Shape();
  outer.moveTo(-hw, -hh);
  outer.lineTo(hw, -hh);
  outer.lineTo(hw, hh);
  outer.lineTo(-hw, hh);
  outer.closePath();

  // Clockwise jagged perimeter hole around central smash opening
  const holePts: Array<[number, number]> = [];
  const segs = 6;
  // Bottom inner jagged edge (left -> right) -> wait: clockwise in 2D (x,y) goes bottom-left -> top-left -> top-right -> bottom-right!
  for (let i = 0; i < segs; i++) {
    const t = i / segs;
    const y = -hh * 0.82 + t * height * 0.82;
    const x = -hw + width * (0.06 + rand() * 0.16);
    holePts.push([x, y]);
  }
  for (let i = 0; i < segs; i++) {
    const t = i / segs;
    const x = -hw * 0.82 + t * width * 0.82;
    const y = hh - height * (0.06 + rand() * 0.16);
    holePts.push([x, y]);
  }
  for (let i = 0; i < segs; i++) {
    const t = i / segs;
    const y = hh * 0.82 - t * height * 0.82;
    const x = hw - width * (0.06 + rand() * 0.16);
    holePts.push([x, y]);
  }
  for (let i = 0; i < segs; i++) {
    const t = i / segs;
    const x = hw * 0.82 - t * width * 0.82;
    const y = -hh + height * (0.06 + rand() * 0.16);
    holePts.push([x, y]);
  }

  const hole = new THREE.Path();
  holePts.forEach(([px, py], idx) => {
    if (idx === 0) hole.moveTo(px, py);
    else hole.lineTo(px, py);
  });
  hole.closePath();
  outer.holes.push(hole);

  const bevel = Math.min(thickness * 0.2, 0.0012);
  const geo = new THREE.ExtrudeGeometry(outer, {
    depth: Math.max(0.001, thickness - bevel * 2),
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.7,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -(thickness - bevel * 2) * 0.5);
  return finalizePbrGeometry(geo, 1.5);
}

function deformContrabandSurface(
  worldX: number,
  y: number,
  worldZ: number,
  hw: number,
  hh: number,
  hd: number,
  p1: number,
  p2: number,
): [number, number, number] {
  const nx = THREE.MathUtils.clamp(worldX / hw, -1.04, 1.04);
  const ny = THREE.MathUtils.clamp(y / hh, -1.04, 1.04);
  const nz = THREE.MathUtils.clamp(worldZ / hd, -1.04, 1.04);

  // Smooth rounded corner pull in XZ + top/bottom edge roll-over
  const cornerProd = Math.abs(nx) * Math.abs(nz);
  const cornerBlend = THREE.MathUtils.smoothstep(cornerProd, 0.36, 1.0);
  const edgeX = THREE.MathUtils.smoothstep(Math.abs(nx), 0.62, 1.0);
  const edgeZ = THREE.MathUtils.smoothstep(Math.abs(nz), 0.62, 1.0);
  const edgeY = THREE.MathUtils.smoothstep(Math.abs(ny), 0.48, 1.0);

  const scaleXZ = 1 - cornerBlend * 0.135 - edgeY * (edgeX * 0.055 + edgeZ * 0.055);
  const scaleY = 1 - cornerBlend * 0.22 - (edgeX * 0.14 + edgeZ * 0.14) * edgeY;
  const crownBulge = (1 - nx * nx * 0.72) * (1 - nz * nz * 0.72) * 0.0052 * Math.sign(ny || 1);
  const crinkle =
    Math.sin(worldX * 38 + p1) * Math.cos(worldZ * 32 + p2) * 0.0012 +
    Math.sin((worldX + worldZ) * 65 + p1) * 0.0006;

  return [
    worldX * scaleXZ,
    y * scaleY + crownBulge + crinkle,
    worldZ * scaleXZ,
  ];
}

/**
 * Builds an organically compressed, pillowed contraband brick geometry (zero boxy sharp edges).
 */
export function createContrabandBrickGeometry(
  width = 0.22,
  height = 0.068,
  depth = 0.13,
  seed = 313,
): THREE.BufferGeometry {
  const rand = detroitPrng(seed);
  const geo = new THREE.BoxGeometry(width, height, depth, 18, 8, 14);
  const pos = geo.getAttribute('position');
  const hw = width * 0.5;
  const hh = height * 0.5;
  const hd = depth * 0.5;

  const p1 = rand() * Math.PI * 2;
  const p2 = rand() * Math.PI * 2;

  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = deformContrabandSurface(
      pos.getX(i),
      pos.getY(i),
      pos.getZ(i),
      hw,
      hh,
      hd,
      p1,
      p2,
    );
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  return finalizePbrGeometry(geo, 3.2);
}

/**
 * Builds a contoured, filled sealed baggie silhouette (plump tie, flat press, quarter, or vacuum).
 */
export function createSealedBaggieGeometry(
  variant: 'plump' | 'flat' | 'quarter' | 'vacuum',
  seed = 701,
): THREE.BufferGeometry {
  const rand = detroitPrng(seed);
  const dims =
    variant === 'plump'
      ? { w: 0.082, h: 0.056, d: 0.088 }
      : variant === 'flat'
        ? { w: 0.072, h: 0.016, d: 0.084 }
        : variant === 'quarter'
          ? { w: 0.095, h: 0.038, d: 0.105 }
          : { w: 0.115, h: 0.032, d: 0.145 };

  const geo = new THREE.BoxGeometry(dims.w, dims.h, dims.d, 12, 6, 14);
  const pos = geo.getAttribute('position');
  const hw = dims.w * 0.5;
  const hh = dims.h * 0.5;
  const hd = dims.d * 0.5;
  const phase = rand() * Math.PI * 2;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const nx = x / hw;
    const nz = z / hd; // -1 = sealed bottom, +1 = zip top lip

    // Pinch flat at the zip-top (+Z) and corners, swell smoothly in lower belly
    const zipPinch = THREE.MathUtils.smoothstep(nz, 0.42, 1.0);
    const bellySwell =
      variant === 'plump'
        ? Math.max(0.15, 1 - nz * 0.35) * (1 - nx * nx * 0.45)
        : Math.max(0.22, 1 - Math.abs(nz) * 0.42) * (1 - nx * nx * 0.42);

    const organicLump =
      Math.sin(x * 75 + phase) * Math.cos(z * 64 + phase) * (variant === 'flat' ? 0.0012 : 0.0028);

    // Taper corners organically
    const sideTaper = variant === 'plump' ? 1 - Math.max(0, nz) * 0.38 : 1 - Math.abs(nz) * 0.08;
    x *= sideTaper;

    // Flatten into sealed seam at zip top (+Z) and pinched bottom (-Z)
    const endFlatten = variant === 'vacuum' ? THREE.MathUtils.smoothstep(Math.abs(nz), 0.72, 1.0) : zipPinch;
    y = y * bellySwell * (1 - endFlatten * 0.9) + organicLump * (1 - endFlatten);

    // Shift bottom flush to y >= 0
    pos.setXYZ(i, x, y + hh * 0.85, z);
  }
  pos.needsUpdate = true;

  // Ensure strictly seated on Y = 0
  geo.computeBoundingBox();
  if (geo.boundingBox) {
    geo.translate(0, -geo.boundingBox.min.y, 0);
  }
  return finalizePbrGeometry(geo, 6.0);
}

/**
 * Helper: transforms an extrusion drawn in (x = +Y_muzzle, y = +Z_underside, z = width_X)
 * into vertical long-gun coordinates (X = thickness, Y = muzzle up, Z = underside forward).
 */
function orientVerticalFirearmExtrude(geo: THREE.BufferGeometry, thickness: number): THREE.BufferGeometry {
  geo.translate(0, 0, -thickness * 0.5);
  geo.rotateZ(Math.PI * 0.5);
  geo.rotateY(Math.PI * 0.5);
  return finalizePbrGeometry(geo, 3.0);
}

/**
 * Angled-shoulder beveled semi-auto pistol slide centered at (0,0,0) along Z,
 * featuring a melted bullnose muzzle taper, recessed top-right ejection port relief,
 * and genuine carved inward slanted front & rear cocking serrations.
 */
export function createPistolSlideGeometry(
  length = 0.178,
  width = 0.025,
  height = 0.0215,
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const topHw = hw * 0.72;
  const shoulderY = hh * 0.30;
  const bevel = 0.0017;

  const shape = new THREE.Shape();
  shape.moveTo(-hw + bevel, -hh + bevel);
  shape.lineTo(hw - bevel, -hh + bevel);
  shape.lineTo(hw - bevel, shoulderY);
  shape.lineTo(topHw, hh - bevel);
  shape.quadraticCurveTo(0, hh + 0.0004, -topHw, hh - bevel);
  shape.lineTo(-hw + bevel, shoulderY);
  shape.closePath();

  const innerLen = Math.max(0.02, length - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerLen,
    steps: 76,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 3,
    curveSegments: 8,
  });
  geo.translate(0, 0, -innerLen * 0.5);

  const pos = geo.getAttribute('position');
  const halfL = length * 0.5;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    const z = pos.getZ(i);

    // Front muzzle bullnose melt & subtle slide-rail chamfer (z near +halfL)
    if (z > halfL * 0.72) {
      const m = THREE.MathUtils.smoothstep(z, halfL * 0.72, halfL);
      x *= 1 - m * 0.13;
      if (y > -hh * 0.35) {
        y -= m * 0.0015;
      }
    }

    // Crisp slanted asymmetric sawtooth cocking serrations on side flanks (rear 7 & front 5)
    if (Math.abs(x) > hw * 0.74 && y < shoulderY + 0.0015 && y > -hh * 0.72) {
      const slantZ = z - y * 0.24;
      let serration = 0;
      if (slantZ > -0.079 && slantZ < -0.041) {
        const phase = ((slantZ + 0.079) / 0.0054) % 1;
        const env =
          THREE.MathUtils.smoothstep(slantZ, -0.079, -0.076) *
          (1 - THREE.MathUtils.smoothstep(slantZ, -0.044, -0.041));
        const tooth = phase < 0.65 ? Math.sin((phase / 0.65) * Math.PI) : 0;
        serration = tooth * env;
      } else if (slantZ > 0.046 && slantZ < 0.072) {
        const phase = ((slantZ - 0.046) / 0.0052) % 1;
        const env =
          THREE.MathUtils.smoothstep(slantZ, 0.046, 0.049) *
          (1 - THREE.MathUtils.smoothstep(slantZ, 0.069, 0.072));
        const tooth = phase < 0.65 ? Math.sin((phase / 0.65) * Math.PI) : 0;
        serration = tooth * env;
      }
      if (serration > 0) {
        const yFade =
          THREE.MathUtils.smoothstep(y, -hh * 0.72, -hh * 0.45) *
          (1 - THREE.MathUtils.smoothstep(y, shoulderY - 0.001, shoulderY + 0.0015));
        x -= Math.sign(x) * serration * yFade * 0.0017;
      }
    }

    // Deep sculpted right-side ejection port recess (z in [-0.015, 0.029]) seating the barrel hood cleanly
    if (x > 0.0005 && y > -0.001 && z > -0.015 && z < 0.029) {
      const zMask =
        THREE.MathUtils.smoothstep(z, -0.015, -0.007) *
        (1 - THREE.MathUtils.smoothstep(z, 0.021, 0.029));
      const xMask = THREE.MathUtils.smoothstep(x, 0.0005, 0.0065);
      const yMask = THREE.MathUtils.smoothstep(y, -0.001, hh * 0.85);
      const cut = zMask * xMask * yMask;
      y -= cut * 0.0052;
      x -= cut * 0.0032;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;

  return finalizePbrGeometry(geo, 5.0);
}

/**
 * Ergonomic contoured combat pistol polymer frame profile with 3D palm swell & rounded front/backstrap (muzzle +Z, up +Y).
 */
export function createPistolFrameProfileGeometry(thickness = 0.0225): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  // Start at muzzle dust-cover tip (+X_shape = +Z muzzle, +Y_shape = +Y up)
  shape.moveTo(0.097, 0.073);
  // Top rail deck back to rear tang
  shape.lineTo(-0.072, 0.076);
  // Swept extended beavertail tang
  shape.quadraticCurveTo(-0.088, 0.075, -0.068, 0.060);
  // Palm-swell curved backstrap down to heel
  shape.quadraticCurveTo(-0.075, 0.036, -0.068, 0.011);
  // Flared magwell rim
  shape.lineTo(-0.071, 0.007);
  shape.lineTo(-0.026, 0.007);
  // Contoured finger-grooved front strap
  shape.lineTo(-0.028, 0.012);
  shape.quadraticCurveTo(-0.022, 0.023, -0.029, 0.034);
  shape.quadraticCurveTo(-0.023, 0.045, -0.030, 0.055);
  // High trigger-guard knuckle undercut
  shape.quadraticCurveTo(-0.026, 0.064, -0.014, 0.064);
  // Dust cover bottom rail out to beveled muzzle nose
  shape.lineTo(0.093, 0.064);
  shape.lineTo(0.098, 0.069);
  shape.closePath();

  const bevel = 0.0038;
  const innerD = Math.max(0.006, thickness - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerD,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 4,
    curveSegments: 12,
  });
  geo.translate(0, 0, -innerD * 0.5);
  geo.rotateY(-Math.PI * 0.5);

  // Add subtle 3D anatomical palm swell & slim tapered dust-cover rail channel
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (y < 0.058 && z < -0.015) {
      const zCenter = -0.049;
      const nz = THREE.MathUtils.clamp((z - zCenter) / 0.026, -1, 1);
      const ny = THREE.MathUtils.clamp((y - 0.033) / 0.024, -1, 1);
      const swell = (1 - nz * nz * 0.28) * (1 - ny * ny * 0.16);
      x *= 0.80 + swell * 0.24;
    } else if (z > 0.02) {
      x *= 0.90;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;

  return finalizePbrGeometry(geo, 5.0);
}

/**
 * Hollow combat D-loop pistol trigger guard extruded along thickness (muzzle +Z, up +Y).
 */
export function createPistolTriggerGuardGeometry(thickness = 0.012): THREE.BufferGeometry {
  const outer = new THREE.Shape();
  outer.moveTo(-0.026, 0.064);
  outer.lineTo(0.021, 0.064);
  outer.lineTo(0.019, 0.042);
  outer.quadraticCurveTo(0.004, 0.039, -0.025, 0.045);
  outer.closePath();

  const hole = new THREE.Path();
  hole.moveTo(-0.020, 0.060);
  hole.lineTo(-0.019, 0.048);
  hole.quadraticCurveTo(0.002, 0.044, 0.013, 0.046);
  hole.lineTo(0.014, 0.060);
  hole.closePath();
  outer.holes.push(hole);

  const bevel = 0.0012;
  const innerD = Math.max(0.004, thickness - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(outer, {
    depth: innerD,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -innerD * 0.5);
  geo.rotateY(-Math.PI * 0.5);
  return finalizePbrGeometry(geo, 6.0);
}

/**
 * Sculpted polymer carbine collapsible stock with triangular lightening cutout (vertical rack orientation).
 */
export function createCarbineStockGeometry(thickness = 0.034): THREE.BufferGeometry {
  // x_2d = +Y_muzzle (0.015 .. 0.195), y_2d = +Z_underside (-0.018 .. +0.088)
  const outer = new THREE.Shape();
  outer.moveTo(0.013, -0.016); // Top butt heel
  outer.lineTo(0.115, -0.017); // Sloped cheek weld crest
  outer.quadraticCurveTo(0.155, -0.015, 0.186, -0.014); // Buffer collar top
  outer.lineTo(0.186, 0.016);  // Buffer collar bottom
  outer.quadraticCurveTo(0.152, 0.020, 0.135, 0.042); // Friction-lock strut
  outer.quadraticCurveTo(0.095, 0.058, 0.026, 0.090); // Angled CTR A-frame lower strut to toe
  outer.lineTo(0.013, 0.090);  // Butt toe
  outer.closePath();

  // Smooth rounded CTR triangular lightening slot hole
  const hole = new THREE.Path();
  hole.moveTo(0.042, 0.024);
  hole.lineTo(0.042, 0.068);
  hole.quadraticCurveTo(0.072, 0.054, 0.122, 0.024);
  hole.closePath();
  outer.holes.push(hole);

  const bevel = 0.0046;
  const innerD = Math.max(0.01, thickness - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(outer, {
    depth: innerD,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 4,
    curveSegments: 10,
  });
  const result = orientVerticalFirearmExtrude(geo, innerD);
  // Sculpt rounded SOPMOD cheekweld saddle along top half & taper lower A-frame web thinner
  const pos = result.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const z = pos.getZ(i);
    if (z > 0.018) {
      x *= 0.68; // Sleek slim lower strut
    } else if (z < 0.012) {
      const saddle = 1 + Math.max(0, 1 - Math.abs(z + 0.002) / 0.02) * 0.14;
      x *= saddle;
    }
    pos.setX(i, x);
  }
  pos.needsUpdate = true;
  return finalizePbrGeometry(result, 3.5);
}

/**
 * Contoured forged AR-15 lower receiver + flared magwell + integral trigger guard + curved grip
 * or modular lower hull in vertical rack coordinates (x_2d = +Y_muzzle, y_2d = +Z_underside).
 */
export function createArLowerReceiverGeometry(thickness = 0.032): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  // Receiver upper deck seam (y_2d = +0.010, runs from rear stock ring x=0.225 to pivot x=0.415)
  shape.moveTo(0.222, 0.008);
  shape.lineTo(0.415, 0.008);
  // Front magwell bevel extending toward +Z (+y_2d)
  shape.lineTo(0.418, 0.068);
  // Flared magwell bottom
  shape.lineTo(0.352, 0.072);
  // Front of trigger guard stepping up toward lower hull
  shape.lineTo(0.348, 0.036);
  // Rear of trigger well / grip tang junction
  shape.lineTo(0.268, 0.038);
  // Grip mounting boss
  shape.lineTo(0.236, 0.036);
  shape.lineTo(0.222, 0.022);
  shape.closePath();

  const bevel = 0.0024;
  const innerD = Math.max(0.01, thickness - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerD,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 2,
  });
  return orientVerticalFirearmExtrude(geo, innerD);
}

/**
 * Arched cylindrical-crown AR-15 upper receiver body with carved right-side ejection port pocket (vertical rack orientation: along Y).
 */
export function createArUpperCrownGeometry(
  length = 0.195,
  width = 0.034,
  height = 0.034,
): THREE.BufferGeometry {
  // Cross section in (X, Z) extruded along length (Y)
  const hw = width * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0.008);
  shape.lineTo(hw, 0.008);
  shape.lineTo(hw * 0.92, -height * 0.38);
  shape.quadraticCurveTo(0, -height * 0.95, -hw * 0.92, -height * 0.38);
  shape.closePath();

  const bevel = 0.002;
  const innerLen = Math.max(0.02, length - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerLen,
    steps: 36,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments: 2,
    curveSegments: 10,
  });
  // Rotate so extrusion length runs along +Y (vertical rack barrel axis)
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(0, bevel, 0);

  // Carve right-side ejection port pocket so chrome bolt carrier sits recessed cleanly inside upper
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (x > hw * 0.45 && y > length * 0.42 && y < length * 0.78 && z > -height * 0.45 && z < 0.006) {
      const yEnv =
        THREE.MathUtils.smoothstep(y, length * 0.42, length * 0.48) *
        (1 - THREE.MathUtils.smoothstep(y, length * 0.72, length * 0.78));
      const zEnv =
        THREE.MathUtils.smoothstep(z, -height * 0.45, -height * 0.25) *
        (1 - THREE.MathUtils.smoothstep(z, -0.002, 0.006));
      x -= yEnv * zEnv * 0.0046;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;

  return finalizePbrGeometry(geo, 3.0);
}

/**
 * Ergonomic swept AR pistol grip with beavertail, finger groove & elliptical palm swell (vertical rack coordinates).
 */
export function createArGripGeometry(thickness = 0.027): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  // x_2d = +Y_muzzle, y_2d = +Z_underside
  shape.moveTo(0.228, 0.030); // Rear beavertail tang
  shape.lineTo(0.285, 0.033); // Front tang
  shape.quadraticCurveTo(0.290, 0.056, 0.278, 0.072); // Upper trigger reach relief
  shape.quadraticCurveTo(0.282, 0.086, 0.266, 0.118); // Front strap with finger swell
  shape.lineTo(0.225, 0.121); // Grip floorplate
  shape.quadraticCurveTo(0.242, 0.078, 0.228, 0.030); // Concave backstrap palm curve
  shape.closePath();

  const bevel = 0.0055;
  const innerD = Math.max(0.006, thickness - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerD,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.78,
    bevelSegments: 5,
    curveSegments: 10,
  });
  const result = orientVerticalFirearmExtrude(geo, innerD);
  // Pinch front/rear straps slightly to create realistic elliptical AR grip ergonomics
  const pos = result.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ny = THREE.MathUtils.clamp((y - 0.256) / 0.03, -1, 1);
    const nz = THREE.MathUtils.clamp((z - 0.076) / 0.044, -1, 1);
    const palm = (1 - ny * ny * 0.24) * (1 - nz * nz * 0.12);
    x *= 0.80 + palm * 0.22;
    pos.setX(i, x);
  }
  pos.needsUpdate = true;
  return finalizePbrGeometry(result, 4.0);
}

/**
 * Curved 30-round 5.56 PMAG silhouette sweeping outward (+Z) and forward (+Y) with carved horizontal traction ribs (vertical rack coordinates).
 */
export function createCurvedMagazineGeometry(thickness = 0.0215): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  // Top inside magwell at x=0.354..0.412, y=0.055 -> sweeping down/outward to y=0.195 and forward to x=0.448
  shape.moveTo(0.354, 0.055);
  shape.lineTo(0.412, 0.055);
  shape.quadraticCurveTo(0.422, 0.130, 0.450, 0.186); // Smooth forward banana spine
  shape.lineTo(0.392, 0.200); // Angled tactical floorplate
  shape.quadraticCurveTo(0.368, 0.135, 0.354, 0.055); // Matching rear curve
  shape.closePath();

  const bevel = 0.0022;
  const innerD = Math.max(0.008, thickness - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerD,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments: 2,
    curveSegments: 12,
  });
  const result = orientVerticalFirearmExtrude(geo, innerD);
  // Taper lateral profile slightly toward rear/front spine so PMAG looks machined & sleek
  const pos = result.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const z = pos.getZ(i);
    if (z > 0.075 && Math.abs(x) > thickness * 0.3) {
      const rib = Math.sin(((z - 0.075) / 0.12) * Math.PI * 10);
      if (rib > 0.3) {
        x -= Math.sign(x) * 0.0008;
      }
    }
    pos.setX(i, x);
  }
  pos.needsUpdate = true;
  return finalizePbrGeometry(result, 3.5);
}

function subdivideShapeEdge(
  shape: THREE.Shape,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  segments: number,
): void {
  for (let s = 1; s <= segments; s++) {
    const t = s / segments;
    shape.lineTo(THREE.MathUtils.lerp(x0, x1, t), THREE.MathUtils.lerp(y0, y1, t));
  }
}

/**
 * Hollow octagonal M-LOK free-float handguard shroud running along +Y
 * with subdivided flat facets so genuine inward-carved side/bottom M-LOK slots & beveled muzzle slash render cleanly.
 */
export function createArHandguardOctagonGeometry(
  length = 0.225,
  outerRadius = 0.023,
  innerRadius = 0.0165,
): THREE.BufferGeometry {
  const outer = new THREE.Shape();
  const verts: Array<[number, number]> = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    verts.push([Math.cos(a) * outerRadius, Math.sin(a) * outerRadius]);
  }
  outer.moveTo(verts[0][0], verts[0][1]);
  for (let i = 0; i < 8; i++) {
    const next = verts[(i + 1) % 8];
    subdivideShapeEdge(outer, verts[i][0], verts[i][1], next[0], next[1], 6);
  }
  outer.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, innerRadius, 0, Math.PI * 2, true);
  outer.holes.push(hole);

  const bevel = 0.0014;
  const innerLen = Math.max(0.02, length - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(outer, {
    depth: innerLen,
    steps: 64,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.7,
    bevelSegments: 2,
    curveSegments: 12,
  });
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(0, bevel, 0);

  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const r = Math.hypot(x, z);

    // Carve 4 real inward M-LOK slots along left/right & bottom flats (now populated with grid vertices!)
    if (r > outerRadius * 0.8 && y > 0.024 && y < length - 0.024) {
      const isSideFlat = Math.abs(x) > outerRadius * 0.78 && Math.abs(z) < outerRadius * 0.34;
      const isBottomFlat = z > outerRadius * 0.78 && Math.abs(x) < outerRadius * 0.34;
      if (isSideFlat || isBottomFlat) {
        const pitch = 0.044;
        const localY = (y - 0.028) % pitch;
        if (localY > 0.005 && localY < 0.035) {
          const slotEnv =
            THREE.MathUtils.smoothstep(localY, 0.005, 0.010) *
            (1 - THREE.MathUtils.smoothstep(localY, 0.030, 0.035));
          const halfSpan = outerRadius * 0.32;
          const sideEnv = isSideFlat
            ? 1 - THREE.MathUtils.smoothstep(Math.abs(z), halfSpan * 0.45, halfSpan)
            : 1 - THREE.MathUtils.smoothstep(Math.abs(x), halfSpan * 0.45, halfSpan);
          const carve = slotEnv * sideEnv * 0.0032;
          if (isSideFlat) {
            x -= Math.sign(x) * carve;
          } else {
            z -= carve;
          }
        }
      }
    }
    // Slight tactical 20-deg angled slash cut on lower front lip
    if (y > length - 0.018 && z > -0.005) {
      y -= THREE.MathUtils.smoothstep(z, -0.005, outerRadius) * 0.007;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  return finalizePbrGeometry(geo, 3.5);
}

/**
 * Sculpted walnut Monte Carlo shotgun buttstock with swept pistol-grip wrist (vertical rack coordinates).
 */
export function createShotgunStockGeometry(thickness = 0.034): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  // x_2d = +Y_muzzle (0.020 .. 0.242), y_2d = +Z_underside (-0.015 .. +0.088)
  shape.moveTo(0.020, -0.012); // Butt heel top
  shape.lineTo(0.115, -0.014); // Monte Carlo comb crest
  shape.quadraticCurveTo(0.185, -0.006, 0.242, 0.002); // Wrist top tang into receiver
  shape.lineTo(0.242, 0.034); // Receiver joint bottom
  shape.quadraticCurveTo(0.205, 0.036, 0.192, 0.068); // Pistol-grip knob curve
  shape.quadraticCurveTo(0.172, 0.046, 0.020, 0.088); // Lower stock belly sweep to butt toe
  shape.closePath();

  const bevel = 0.0045;
  const innerD = Math.max(0.01, thickness - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerD,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.9,
    bevelSegments: 3,
    curveSegments: 10,
  });
  const result = orientVerticalFirearmExtrude(geo, innerD);
  const uv = result.getAttribute('uv');
  if (uv) {
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i);
      const v = uv.getY(i);
      uv.setXY(i, v, u);
    }
    uv.needsUpdate = true;
  }
  return result;
}

/**
 * Builds a contoured shooter's-cut SAPI plate carrier torso geometry lying flat in XZ
 * (neck/shoulders toward -Z, bottom waist hem toward +Z, thickness along +Y).
 */
export function createPlateCarrierContourGeometry(
  width = 0.28,
  length = 0.34,
  thickness = 0.042,
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const hl = length * 0.5;
  const r = 0.014;
  const shape = new THREE.Shape();

  // Bottom hem (-y -> +Z) moving counter-clockwise around torso
  shape.moveTo(-hw + r, -hl);
  shape.lineTo(hw - r, -hl);
  shape.quadraticCurveTo(hw, -hl, hw, -hl + r);
  // Side flank up to rib taper
  shape.lineTo(hw, hl * 0.06);
  // Shooter's cut inward to armhole & shoulder strap outer edge
  shape.quadraticCurveTo(hw * 0.94, hl * 0.28, hw * 0.62, hl * 0.62);
  shape.lineTo(hw * 0.54, hl * 0.94);
  shape.quadraticCurveTo(hw * 0.52, hl, hw * 0.43, hl);
  // Right shoulder strap top
  shape.lineTo(hw * 0.28, hl);
  shape.quadraticCurveTo(hw * 0.23, hl * 0.72, 0, hl * 0.70);
  // Left collar scoop & left shoulder strap
  shape.quadraticCurveTo(-hw * 0.23, hl * 0.72, -hw * 0.28, hl);
  shape.lineTo(-hw * 0.43, hl);
  shape.quadraticCurveTo(-hw * 0.52, hl, -hw * 0.54, hl * 0.94);
  shape.lineTo(-hw * 0.62, hl * 0.62);
  shape.quadraticCurveTo(-hw * 0.94, hl * 0.28, -hw, hl * 0.06);
  shape.lineTo(-hw, -hl + r);
  shape.quadraticCurveTo(-hw, -hl, -hw + r, -hl);

  const bevel = Math.min(0.009, thickness * 0.28);
  const innerD = Math.max(0.006, thickness - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerD,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.9,
    bevelSegments: 3,
    curveSegments: 10,
  });
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(0, bevel, 0);
  return finalizePbrGeometry(geo, 3.0);
}

/**
 * Builds a beveled octagonal SAPI ballistic trauma plate insert / pouch contour lying in XZ.
 */
export function createBeveledSapiPlateGeometry(
  width = 0.21,
  length = 0.25,
  thickness = 0.022,
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const hl = length * 0.5;
  const cutX = hw * 0.58;
  const cutY = hl * 0.58;

  const shape = new THREE.Shape();
  shape.moveTo(-hw + 0.012, -hl);
  shape.lineTo(hw - 0.012, -hl);
  shape.quadraticCurveTo(hw, -hl, hw, -hl + 0.012);
  shape.lineTo(hw, cutY);
  shape.lineTo(cutX, hl);
  shape.lineTo(-cutX, hl);
  shape.lineTo(-hw, cutY);
  shape.lineTo(-hw, -hl + 0.012);
  shape.quadraticCurveTo(-hw, -hl, -hw + 0.012, -hl);

  const bevel = 0.005;
  const innerD = Math.max(0.004, thickness - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerD,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 2,
    curveSegments: 6,
  });
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(0, bevel, 0);
  return finalizePbrGeometry(geo, 3.2);
}

/**
 * Builds a realistic pinched, gusseted heat-sealed Mylar stash pouch seated at y=0.
 * Plump rounded bottom gusset -> curved mid-belly -> flat heat-sealed upper tear collar with V-notches.
 */
export function createPinchedMylarPouchGeometry(
  width = 0.112,
  height = 0.148,
  depth = 0.032,
  seed = 407,
): THREE.BufferGeometry {
  const rand = detroitPrng(seed);
  const phase = rand() * Math.PI * 2;
  const geo = new THREE.BoxGeometry(width, height, depth, 14, 18, 6);
  const pos = geo.getAttribute('position');
  const hw = width * 0.5;
  const hh = height * 0.5;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const nx = x / hw; // -1..1
    const ny = y / hh; // -1 (bottom gusset) .. +1 (top tear lip)

    // Foil seal pinch: flat thin lip at top (ny > 0.55) and crimped seam at very bottom (ny < -0.9)
    const topPinch = THREE.MathUtils.smoothstep(ny, 0.35, 0.76);
    const botCrimped = THREE.MathUtils.smoothstep(-ny, 0.84, 1.0);
    // Swell fullness in lower-mid gusset belly
    const belly = Math.sin(THREE.MathUtils.clamp((ny + 1) * 0.5, 0, 1) * Math.PI * 0.88);
    const gussetFlare = Math.exp(-Math.pow((ny + 0.55) / 0.42, 2)) * 0.25;
    const widthProfile = 1 - nx * nx * 0.36;

    // Slight corner rounding & tear-notch indent at ny ~ 0.78 on outer edges
    const tearNotch = Math.exp(-Math.pow((ny - 0.76) / 0.08, 2)) * Math.max(0, Math.abs(nx) - 0.78) * 0.025;
    const cornerTaper = Math.max(0, Math.abs(nx) - 0.8) * Math.max(0, Math.abs(ny) - 0.8) * 0.04;
    x -= Math.sign(x || 1) * (tearNotch + cornerTaper);

    // Subtle organic foil crinkle across filled pouch belly
    const crinkle =
      (Math.sin(x * 85 + phase) * Math.cos(y * 55 + phase) * 0.0012 +
        Math.sin(y * 120 + phase) * 0.0005) *
      (1 - topPinch * 0.85);

    const zScale = Math.max(0.08, (0.28 + belly * 0.74 + gussetFlare) * widthProfile * (1 - topPinch * 0.86) * (1 - botCrimped * 0.55));
    z = z * zScale + Math.sign(z || 1) * crinkle;

    // Shift slightly so bottom sits flush on y = 0
    y += hh;
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;

  geo.computeBoundingBox();
  if (geo.boundingBox) {
    geo.translate(0, -geo.boundingBox.min.y, 0);
  }
  const finalized = finalizePbrGeometry(geo, 1.0, true);
  // Keep printed artwork strictly on broad front/back faces; clamp side gussets & crimp edges to solid foil corner pixel
  const fNor = finalized.getAttribute('normal');
  const fUv = finalized.getAttribute('uv');
  if (fNor && fUv) {
    for (let i = 0; i < fNor.count; i++) {
      if (Math.abs(fNor.getZ(i)) < 0.45) {
        fUv.setXY(i, 0.03, 0.03);
      }
    }
    fUv.needsUpdate = true;
  }
  return finalized;
}

/**
 * Builds a contoured tape band sleeve that hugs createContrabandBrickGeometry's exact curvature
 * so packing tape bands wrap organically with zero boxy protruding corners or gaps.
 */
export function createContouredTapeBandGeometry(
  brickW: number,
  brickH: number,
  brickD: number,
  bandWidth: number,
  thickness = 0.0014,
  axis: 'x' | 'z' = 'x',
  seed = 313,
  centerOffset = 0,
): THREE.BufferGeometry {
  const rand = detroitPrng(seed);
  const p1 = rand() * Math.PI * 2;
  const p2 = rand() * Math.PI * 2;

  const w = axis === 'x' ? bandWidth : brickW;
  const d = axis === 'z' ? bandWidth : brickD;
  const h = brickH;

  const geo = new THREE.BoxGeometry(w, h, d, axis === 'x' ? 6 : 18, 8, axis === 'z' ? 6 : 14);
  const pos = geo.getAttribute('position');
  const hw = brickW * 0.5;
  const hh = brickH * 0.5;
  const hd = brickD * 0.5;

  for (let i = 0; i < pos.count; i++) {
    const rawX = pos.getX(i);
    const rawY = pos.getY(i);
    const rawZ = pos.getZ(i);

    const worldX = axis === 'x' ? rawX + centerOffset : rawX;
    const worldZ = axis === 'z' ? rawZ + centerOffset : rawZ;

    const [sx, sy, sz] = deformContrabandSurface(worldX, rawY, worldZ, hw, hh, hd, p1, p2);
    const edgeFrac = axis === 'x' ? Math.abs(rawX) / (bandWidth * 0.5) : Math.abs(rawZ) / (bandWidth * 0.5);
    const edgeTaper = edgeFrac > 0.8 ? 0.65 : 1.0;
    const t = thickness * edgeTaper;

    const expandedX = axis === 'x' ? sx : sx * (1 + t / hw);
    const expandedY = sy * (1 + t / hh);
    const expandedZ = axis === 'z' ? sz : sz * (1 + t / hd);

    pos.setXYZ(
      i,
      axis === 'x' ? expandedX - centerOffset : expandedX,
      expandedY,
      axis === 'z' ? expandedZ - centerOffset : expandedZ,
    );
  }
  pos.needsUpdate = true;
  return finalizePbrGeometry(geo, 3.6);
}

/**
 * Builds a single continuous rounded-90° L-angle bracket or edge protector extruded along Y.
 * Outer corner sits near (0, y, 0) with legA extending along -X and legB along -Z (in XZ plane after rotation).
 */
export function createExtrudedLBracketGeometry(
  legA = 0.06,
  legB = 0.06,
  thickness = 0.008,
  length = 0.5,
  cornerRadius = 0.01,
  bevel = 0.0018,
): THREE.BufferGeometry {
  const t = Math.max(0.002, thickness - bevel * 2);
  const rOut = Math.max(t * 0.6, Math.min(cornerRadius, legA * 0.5, legB * 0.5));
  const rIn = Math.max(0.0008, rOut - t);

  const shape = new THREE.Shape();
  // Corner apex at (0, 0), legA along -X, legB along -Y (which rotates to -Z)
  shape.moveTo(-legA, 0);
  shape.lineTo(-rOut, 0);
  shape.quadraticCurveTo(0, 0, 0, -rOut);
  shape.lineTo(0, -legB);
  shape.lineTo(-t, -legB);
  shape.lineTo(-t, -t - rIn);
  shape.quadraticCurveTo(-t, -t, -t - rIn, -t);
  shape.lineTo(-legA, -t);
  shape.closePath();

  const innerLen = Math.max(0.004, length - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerLen,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -innerLen * 0.5);
  geo.rotateX(-Math.PI * 0.5);
  return finalizePbrGeometry(geo, 2.5);
}

/**
 * Builds a plush curved watch pillow cushion with rounded saddle arch & pinched bolster seams.
 */
export function createCurvedPillowGeometry(
  width = 0.072,
  height = 0.036,
  depth = 0.072,
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(width, height, depth, 12, 8, 12);
  const pos = geo.getAttribute('position');
  const hw = width * 0.5;
  const hh = height * 0.5;
  const hd = depth * 0.5;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const nx = x / hw;
    const ny = y / hh;
    const nz = z / hd;

    // Convex bolster cushion profile: arched crown along X, soft pinched side seams in Z
    const crown = (1 - nx * nx * 0.36) * (1 - nz * nz * 0.32);
    const cornerPinch = Math.max(0, Math.abs(nx) * Math.abs(nz) - 0.45) * 0.32;
    const edgeSeamPinch = THREE.MathUtils.smoothstep(Math.abs(nz), 0.72, 1.0) * 0.35;

    x *= 1 - cornerPinch * 0.25;
    z *= 1 - cornerPinch * 0.22;
    y = y * crown * (1 - edgeSeamPinch * 0.55) + (1 - nx * nx) * 0.004 * Math.sign(ny || 1);

    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  return finalizePbrGeometry(geo, 6.0);
}

/**
 * Builds a sculpted U/Y-cradle pedestal (for pistol displays & long-gun butt pockets).
 */
export function createSculptedPistolCradleGeometry(
  width = 0.026,
  height = 0.044,
  depth = 0.032,
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const waist = hw * 0.48;
  const saddle = hh * 0.36;

  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(hw * 0.85, -hh * 0.65);
  shape.quadraticCurveTo(waist, -hh * 0.1, hw * 0.92, hh);
  shape.lineTo(hw * 0.58, hh);
  shape.quadraticCurveTo(0, saddle, -hw * 0.58, hh);
  shape.lineTo(-hw * 0.92, hh);
  shape.quadraticCurveTo(-waist, -hh * 0.1, -hw * 0.85, -hh * 0.65);
  shape.closePath();

  const bevel = Math.min(0.0025, depth * 0.18);
  const innerD = Math.max(0.004, depth - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerD,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 3,
    curveSegments: 8,
  });
  geo.translate(0, 0, -innerD * 0.5);
  return finalizePbrGeometry(geo, 5.0);
}

/**
 * Builds an ergonomic angled wedge or overhanging hood housing (for biometric consoles, rain visors, & display wedges).
 * Extruded across X (width), with flat rear wall at Z = -bottomDepth/2 and sloped front from bottomDepth to topDepth.
 */
export function createAngledWedgeHousingGeometry(
  width: number,
  height: number,
  bottomDepth: number,
  topDepth: number,
  bevel = 0.006,
): THREE.BufferGeometry {
  const safeB = Math.min(bevel, width * 0.18, height * 0.18, bottomDepth * 0.2, topDepth * 0.2);
  const hh = height * 0.5 - safeB;
  const halfBot = bottomDepth * 0.5 - safeB;
  const frontTop = -halfBot + (topDepth - safeB * 2);

  // Side profile in 2D: X_shape = +Z (front), Y_shape = +Y (up)
  const shape = new THREE.Shape();
  shape.moveTo(-halfBot, -hh);
  shape.lineTo(halfBot, -hh);
  shape.lineTo(frontTop, hh);
  shape.lineTo(-halfBot, hh);
  shape.closePath();

  const innerW = Math.max(0.004, width - safeB * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerW,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: safeB,
    bevelSize: safeB * 0.9,
    bevelSegments: 3,
    curveSegments: 6,
  });
  geo.translate(0, 0, -innerW * 0.5);
  // Rotate +X_shape -> +Z, +Z_extrude -> -X (symmetric across X!)
  geo.rotateY(-Math.PI * 0.5);
  return finalizePbrGeometry(geo, 3.0);
}

/**
 * Builds a tapered trapezoidal sensor/shroud body with softly convex front & beveled edges (for PIR sensors, ribs, hoods).
 */
export function createTrapezoidHoodGeometry(
  width: number,
  height: number,
  depth: number,
  topTaperX = 0.84,
  frontCrown = 0.006,
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(width, height, depth, 14, 12, 8);
  const pos = geo.getAttribute('position');
  const hw = width * 0.5;
  const hh = height * 0.5;
  const hd = depth * 0.5;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const nx = x / hw;
    const ny = y / hh;
    const nz = z / hd;

    // Gentle vertical trapezoid taper + front-to-back bevel taper + smooth arched front face
    const yFactor = 1 - Math.max(0, ny) * (1 - topTaperX) * 0.5;
    const zFrontTaper = nz > 0 ? 0.92 : 1.0;
    const edgeBevel = Math.max(0, Math.abs(nx) * Math.abs(ny) - 0.65) * 0.16;

    x *= yFactor * zFrontTaper * (1 - edgeBevel * 0.25);
    y *= 1 - edgeBevel * 0.18;
    if (nz > 0) {
      z += (1 - nx * nx * 0.8) * (1 - ny * ny * 0.5) * frontCrown;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  return finalizePbrGeometry(geo, 4.0);
}

/**
 * Builds a post-formed laminate countertop with a rolled bullnose front edge & raised backsplash cove lip.
 */
export function createBullnoseCountertopGeometry(
  width: number,
  thickness = 0.04,
  depth = 0.72,
  backsplashHeight = 0.028,
): THREE.BufferGeometry {
  const hd = depth * 0.5;
  const ht = thickness * 0.5;
  const bullR = ht * 0.92;

  // Profile in (X_shape = +Z front-to-back, Y_shape = +Y up)
  const shape = new THREE.Shape();
  shape.moveTo(-hd, -ht);
  shape.lineTo(hd - bullR, -ht);
  // Rolled front bullnose arc
  shape.quadraticCurveTo(hd + bullR * 0.35, -ht, hd + bullR * 0.35, 0);
  shape.quadraticCurveTo(hd + bullR * 0.35, ht, hd - bullR, ht);
  // Flat deck back toward rear backsplash cove
  shape.lineTo(-hd + 0.045, ht);
  shape.quadraticCurveTo(-hd + 0.02, ht, -hd + 0.02, ht + backsplashHeight);
  shape.lineTo(-hd, ht + backsplashHeight);
  shape.closePath();

  const bevel = 0.004;
  const innerW = Math.max(0.02, width - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerW,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 3,
    curveSegments: 8,
  });
  geo.translate(0, 0, -innerW * 0.5);
  geo.rotateY(-Math.PI * 0.5);
  return finalizePbrGeometry(geo, 1.4);
}

/**
 * Builds an extruded steel clipboard spring clamp profile (base, arched jaw, thumb lever).
 */
export function createCurvedSpringClipGeometry(
  width = 0.11,
  height = 0.034,
): THREE.BufferGeometry {
  // Profile in (X_shape = +Z out from board, Y_shape = +Y up-to-down)
  const shape = new THREE.Shape();
  shape.moveTo(0, -height * 0.5);
  shape.lineTo(0.006, -height * 0.5);
  shape.lineTo(0.006, -height * 0.18);
  shape.quadraticCurveTo(0.018, 0, 0.016, height * 0.35);
  shape.lineTo(0.012, height * 0.5);
  shape.lineTo(0.004, height * 0.45);
  shape.lineTo(0.008, height * 0.18);
  shape.lineTo(0.0, height * 0.25);
  shape.closePath();

  const bevel = 0.0018;
  const innerW = Math.max(0.01, width - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerW,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -innerW * 0.5);
  geo.rotateY(-Math.PI * 0.5);
  return finalizePbrGeometry(geo, 4.0);
}

/**
 * Builds a single-piece molded ergonomic waiting-bench seat & backrest shell
 * with rolled waterfall front lip, seat pocket, and curved lumbar support.
 */
export function createContouredBenchShellGeometry(
  width = 0.46,
  seatDepth = 0.42,
  backHeight = 0.44,
  thickness = 0.018,
): THREE.BufferGeometry {
  // Profile in (X_shape = +Z front-to-back, Y_shape = +Y up)
  // Front waterfall edge sits near Z = +seatDepth/2, back rises toward Z = -seatDepth/2
  const fz = seatDepth * 0.52;
  const bz = -seatDepth * 0.44;
  const t = thickness;

  const shape = new THREE.Shape();
  shape.moveTo(fz, -t * 1.4);
  shape.quadraticCurveTo(fz + 0.018, -t * 0.2, fz - 0.01, 0.008);
  // Seat pan hollow
  shape.quadraticCurveTo(0, -0.014, bz + 0.055, 0.014);
  // Lumbar sweep upward
  shape.quadraticCurveTo(bz + 0.005, backHeight * 0.38, bz - 0.024, backHeight);
  // Top rounded crown
  shape.quadraticCurveTo(bz - 0.024 - t * 0.6, backHeight + t * 0.6, bz - 0.024 - t, backHeight - 0.006);
  // Rear outer skin
  shape.quadraticCurveTo(bz - 0.012, backHeight * 0.36, bz + 0.04, -0.004);
  shape.quadraticCurveTo(0, -0.028, fz - 0.01, -0.008);
  shape.quadraticCurveTo(fz + 0.004, -t * 1.5, fz, -t * 1.4);
  shape.closePath();

  const bevel = 0.006;
  const innerW = Math.max(0.06, width - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerW,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 3,
    curveSegments: 10,
  });
  geo.translate(0, 0, -innerW * 0.5);
  geo.rotateY(-Math.PI * 0.5);
  return finalizePbrGeometry(geo, 2.2);
}

/**
 * Builds an interlocking curved-profile galvanized roll-down security shutter slat.
 */
export function createCorrugatedShutterSlatGeometry(
  width = 1.52,
  slatHeight = 0.072,
  thickness = 0.005,
): THREE.BufferGeometry {
  const hh = slatHeight * 0.5;
  const shape = new THREE.Shape();
  // Cross section in (X_shape = +Z thickness/crown, Y_shape = +Y vertical)
  shape.moveTo(-0.003, -hh);
  shape.quadraticCurveTo(0.008, 0, -0.003, hh);
  shape.lineTo(-0.003 - thickness, hh);
  shape.quadraticCurveTo(0.008 - thickness, 0, -0.003 - thickness, -hh);
  shape.closePath();

  const bevel = 0.0012;
  const innerW = Math.max(0.05, width - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerW,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments: 1,
    curveSegments: 6,
  });
  geo.translate(0, 0, -innerW * 0.5);
  geo.rotateY(-Math.PI * 0.5);
  return finalizePbrGeometry(geo, 3.0);
}

/**
 * Builds an authentic triangular pharmacy pill-counting tray with raised outer rim.
 */
export function createPharmacyCountingTrayGeometry(
  size = 0.175,
  rimHeight = 0.022,
): THREE.BufferGeometry {
  const r = size * 0.55;
  const makeTri = (rad: number) => {
    const pts = [
      new THREE.Vector2(0, rad),
      new THREE.Vector2(rad * 0.92, -rad * 0.62),
      new THREE.Vector2(-rad * 0.92, -rad * 0.62),
    ];
    const s = new THREE.Shape();
    s.moveTo((pts[2].x + pts[0].x) * 0.5, (pts[2].y + pts[0].y) * 0.5);
    for (let i = 0; i < 3; i++) {
      const curr = pts[i];
      const next = pts[(i + 1) % 3];
      const midX = (curr.x + next.x) * 0.5;
      const midY = (curr.y + next.y) * 0.5;
      s.quadraticCurveTo(curr.x, curr.y, midX, midY);
    }
    s.closePath();
    return s;
  };

  const outerShape = makeTri(r);
  const rimHole = new THREE.Path();
  const holePts = [
    new THREE.Vector2(0, r * 0.84),
    new THREE.Vector2(r * 0.77, -r * 0.52),
    new THREE.Vector2(-r * 0.77, -r * 0.52),
  ];
  rimHole.moveTo((holePts[2].x + holePts[0].x) * 0.5, (holePts[2].y + holePts[0].y) * 0.5);
  // Clockwise wind for hole
  for (let i = 2; i >= 0; i--) {
    const curr = holePts[i];
    const next = holePts[(i + 2) % 3];
    rimHole.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) * 0.5, (curr.y + next.y) * 0.5);
  }
  rimHole.closePath();
  outerShape.holes.push(rimHole);

  const wallGeo = new THREE.ExtrudeGeometry(outerShape, {
    depth: rimHeight,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 2,
    curveSegments: 8,
  });
  wallGeo.rotateX(-Math.PI * 0.5);
  return finalizePbrGeometry(wallGeo, 4.0);
}

/**
 * Builds a tapered nesting pharmacy distribution tote crate wall shell with flared rim.
 */
export function createTaperedToteCrateGeometry(
  topW = 0.5,
  topD = 0.34,
  height = 0.22,
  wallT = 0.016,
): THREE.BufferGeometry {
  const geo = createHollowBeveledFrameGeometry(topW, topD, height, wallT, 0.005, 0.018, 2.2);
  geo.rotateX(Math.PI * 0.5); // depth becomes height along Y, outerW along X, outerH along Z

  const pos = geo.getAttribute('position');
  const hh = height * 0.5;
  const taper = 0.88;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    const ty = THREE.MathUtils.clamp((y + hh) / height, 0, 1);
    const scale = taper + (1 - taper) * ty;
    const rimFlare = ty > 0.86 ? 1 + (ty - 0.86) * 0.28 : 1.0;
    x *= scale * rimFlare;
    z *= scale * rimFlare;
    pos.setXYZ(i, x, y + hh, z);
  }
  pos.needsUpdate = true;
  return finalizePbrGeometry(geo, 2.2);
}

/**
 * Heavy-frame 6-shot wheelgun revolver chassis with top strap, open cylinder window & grip tang (muzzle +Z, up +Y).
 */
export function createRevolverFrameProfileGeometry(thickness = 0.0175): THREE.BufferGeometry {
  const outer = new THREE.Shape();
  // Top strap out to barrel mount (+X_shape = +Z muzzle, +Y_shape = +Y up)
  outer.moveTo(0.036, 0.106);
  outer.lineTo(-0.044, 0.106);
  outer.quadraticCurveTo(-0.056, 0.095, -0.052, 0.072);
  // Exposed curved steel grip frame tang spine
  outer.quadraticCurveTo(-0.071, 0.054, -0.078, 0.012);
  outer.lineTo(-0.042, 0.010);
  outer.quadraticCurveTo(-0.035, 0.048, -0.022, 0.062);
  outer.lineTo(0.038, 0.064);
  outer.closePath();

  // Open cylinder window cutout (clockwise hole)
  const hole = new THREE.Path();
  hole.moveTo(-0.016, 0.098);
  hole.lineTo(0.026, 0.098);
  hole.lineTo(0.026, 0.071);
  hole.lineTo(-0.016, 0.071);
  hole.closePath();
  outer.holes.push(hole);

  const bevel = 0.002;
  const innerD = Math.max(0.006, thickness - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(outer, {
    depth: innerD,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -innerD * 0.5);
  geo.rotateY(-Math.PI * 0.5);
  return finalizePbrGeometry(geo, 5.0);
}

/**
 * Precision bolt-action chassis sniper stock with sculpted 3D waist neck taper,
 * contoured cheekpiece saddle & oval thumbhole (vertical rack coordinates).
 */
export function createSniperPrecisionStockGeometry(thickness = 0.036): THREE.BufferGeometry {
  const outer = new THREE.Shape();
  // x_2d = +Y_muzzle (0.018 .. 0.340), y_2d = +Z_underside (-0.028 .. +0.104)
  outer.moveTo(0.020, -0.020); // Butt top heel
  outer.quadraticCurveTo(0.068, -0.028, 0.116, -0.025); // Contoured cheek rest saddle
  outer.quadraticCurveTo(0.132, -0.014, 0.148, -0.008); // Ergonomic neck crest
  outer.quadraticCurveTo(0.215, -0.003, 0.334, -0.003); // Forend chassis top bed
  outer.lineTo(0.334, 0.035); // Forend front underside
  outer.quadraticCurveTo(0.275, 0.036, 0.238, 0.044); // Action trigger reach curve
  outer.quadraticCurveTo(0.224, 0.094, 0.198, 0.104); // Vertical precision pistol grip toe
  outer.quadraticCurveTo(0.182, 0.107, 0.172, 0.098);
  outer.quadraticCurveTo(0.174, 0.066, 0.138, 0.057); // Grip rear neck
  outer.quadraticCurveTo(0.104, 0.064, 0.078, 0.071); // Rear monopod bag-rider curve
  outer.quadraticCurveTo(0.048, 0.075, 0.020, 0.074); // Butt bottom toe
  outer.closePath();

  // Smooth ergonomic teardrop/oval thumbhole cutout (clockwise hole)
  const hole = new THREE.Path();
  hole.moveTo(0.068, 0.022);
  hole.bezierCurveTo(0.068, 0.002, 0.116, 0.000, 0.144, 0.008);
  hole.bezierCurveTo(0.162, 0.016, 0.165, 0.042, 0.146, 0.046);
  hole.bezierCurveTo(0.114, 0.052, 0.068, 0.048, 0.068, 0.022);
  hole.closePath();
  outer.holes.push(hole);

  const bevel = 0.0068;
  const innerD = Math.max(0.01, thickness - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(outer, {
    depth: innerD,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.72,
    bevelSegments: 5,
    curveSegments: 14,
  });
  const result = orientVerticalFirearmExtrude(geo, innerD);
  // Sculpt 3D wrist neck taper & vertical grip palm contour so stock doesn't look flat
  const pos = result.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (y > 0.06 && y < 0.17 && z > 0.01) {
      const wFactor = 0.68 + 0.32 * THREE.MathUtils.smoothstep(Math.abs(y - 0.115), 0, 0.055);
      x *= wFactor;
    } else if (y >= 0.17 && y < 0.235 && z > 0.052) {
      x *= 0.88; // Slim sculpted vertical grip neck
    }
    pos.setX(i, x);
  }
  pos.needsUpdate = true;
  return finalizePbrGeometry(result, 3.5);
}

/**
 * Magpul PRS Gen3 style inline precision DMR sniper rifle buttstock (NO thumbhole so AR-10 grip fits cleanly).
 */
export function createPrsSniperStockGeometry(thickness = 0.036): THREE.BufferGeometry {
  const outer = new THREE.Shape();
  // x_2d = +Y_muzzle (0.018 .. 0.225), y_2d = +Z_underside (-0.026 .. +0.094)
  outer.moveTo(0.020, -0.020); // Butt top heel
  outer.lineTo(0.118, -0.024); // Cheek saddle top
  outer.quadraticCurveTo(0.145, -0.016, 0.222, -0.014); // Upper buffer receiver junction
  outer.lineTo(0.222, 0.018);  // Buffer underside
  outer.quadraticCurveTo(0.175, 0.034, 0.112, 0.072); // Angled PRS lower monopod strut
  outer.quadraticCurveTo(0.062, 0.092, 0.020, 0.088); // Lower butt toe
  outer.closePath();

  // Contoured skeletonized PRS lightening cutout
  const hole = new THREE.Path();
  hole.moveTo(0.048, 0.022);
  hole.lineTo(0.048, 0.066);
  hole.quadraticCurveTo(0.095, 0.056, 0.155, 0.022);
  hole.closePath();
  outer.holes.push(hole);

  const bevel = 0.0052;
  const innerD = Math.max(0.01, thickness - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(outer, {
    depth: innerD,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.78,
    bevelSegments: 4,
    curveSegments: 10,
  });
  const result = orientVerticalFirearmExtrude(geo, innerD);
  const pos = result.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const z = pos.getZ(i);
    if (z > 0.022) x *= 0.70;
    pos.setX(i, x);
  }
  pos.needsUpdate = true;
  return finalizePbrGeometry(result, 3.5);
}

/**
 * Lofted anatomical retail display mannequin torso (broad deltoid shoulders, pectoral chest, sculpted waist, iliac hip base) seated at y=0.
 */
export function createMannequinTorsoGeometry(
  shoulderWidth = 0.43,
  torsoHeight = 0.62,
  chestDepth = 0.22,
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(0.14, 0.14, torsoHeight, 32, 22, false);
  const pos = geo.getAttribute('position');
  const hh = torsoHeight * 0.5;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const t = THREE.MathUtils.clamp((y + hh) / torsoHeight, 0, 1); // 0 = hips, 1 = collar
    const r = Math.hypot(x, z) || 0.0001;
    const ux = x / r;
    const uz = z / r;
    const radialBlend = r / 0.14;

    // Anatomical width profile (hip flare -> narrow waist -> broad lats/deltoid shoulders -> neck base)
    const hipW = shoulderWidth * 0.37;
    const waistW = shoulderWidth * 0.31;
    const chestW = shoulderWidth * 0.48;
    const collarW = 0.068;

    let rx: number;
    if (t < 0.28) {
      rx = THREE.MathUtils.lerp(hipW, waistW, THREE.MathUtils.smoothstep(t, 0, 0.28));
    } else if (t < 0.78) {
      rx = THREE.MathUtils.lerp(waistW, chestW, THREE.MathUtils.smoothstep(t, 0.28, 0.78));
    } else {
      rx = THREE.MathUtils.lerp(chestW, collarW, Math.pow(THREE.MathUtils.smoothstep(t, 0.78, 1.0), 0.72));
    }

    // Anatomical front-to-back depth profile (hips -> waist -> pectoral chest -> neck)
    const hipD = chestDepth * 0.46;
    const waistD = chestDepth * 0.39;
    const pecD = chestDepth * 0.52;
    const collarD = 0.066;

    let rz: number;
    if (t < 0.28) {
      rz = THREE.MathUtils.lerp(hipD, waistD, THREE.MathUtils.smoothstep(t, 0, 0.28));
    } else if (t < 0.72) {
      rz = THREE.MathUtils.lerp(waistD, pecD, THREE.MathUtils.smoothstep(t, 0.28, 0.72));
    } else {
      rz = THREE.MathUtils.lerp(pecD, collarD, Math.pow(THREE.MathUtils.smoothstep(t, 0.72, 1.0), 0.78));
    }

    // Pectoral chest projection (+Z front) & subtle shoulder slope drop
    const pecLift = uz > 0 ? Math.exp(-Math.pow((t - 0.64) / 0.16, 2)) * uz * 0.022 : 0;
    const shoulderDrop = Math.pow(Math.abs(ux), 2) * THREE.MathUtils.smoothstep(t, 0.74, 0.96) * 0.036;

    x = ux * rx * radialBlend;
    z = uz * rz * radialBlend + pecLift * radialBlend;
    y = y + hh - shoulderDrop * radialBlend;

    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;

  geo.computeBoundingBox();
  if (geo.boundingBox) {
    geo.translate(0, -geo.boundingBox.min.y, 0);
  }
  return finalizePbrGeometry(geo, 1.8);
}

/**
 * High-cut FAST ballistic helmet closed thick-walled shell with temple ear cutouts & flared rear nape skirt.
 */
export function createBallisticHelmetShellGeometry(radius = 0.124): THREE.BufferGeometry {
  const segU = 32;
  const segV = 16;
  const wallT = 0.009;
  const maxTheta = Math.PI * 0.63;

  const evalShellPoint = (uFrac: number, vFrac: number, rBase: number): [number, number, number] => {
    const phi = uFrac * Math.PI * 2;
    const theta = vFrac * maxTheta;
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);

    let x = Math.sin(phi) * sinT * rBase * 0.93;
    let y = cosT * rBase * 0.98;
    let z = Math.cos(phi) * sinT * rBase * 1.09;

    const absX = Math.abs(x) / (rBase * 0.93);
    const nz = z / (rBase * 1.09);
    // High-cut arched ear relief above the temples
    if (vFrac > 0.45 && absX > 0.44 && nz > -0.48 && nz < 0.52) {
      const cut =
        Math.exp(-Math.pow(nz / 0.36, 2)) *
        THREE.MathUtils.smoothstep(absX, 0.44, 0.96) *
        THREE.MathUtils.smoothstep(vFrac, 0.45, 1.0);
      y += cut * 0.044;
    }
    // Slight front brow lip & rear occipital nape flare
    if (vFrac > 0.65 && nz > 0.52) {
      z += 0.009 * THREE.MathUtils.smoothstep(nz, 0.52, 1.0) * THREE.MathUtils.smoothstep(vFrac, 0.65, 1.0);
    }
    if (vFrac > 0.6 && nz < -0.48) {
      const nape = THREE.MathUtils.smoothstep(-nz, 0.48, 1.0) * THREE.MathUtils.smoothstep(vFrac, 0.6, 1.0);
      z -= 0.01 * nape;
      y -= 0.009 * nape;
    }
    return [x, y, z];
  };

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const cols = segU + 1;
  const rows = segV + 1;
  // Outer surface vertices [0 .. cols*rows - 1]
  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const [px, py, pz] = evalShellPoint(u, v, radius);
      positions.push(px, py, pz);
      uvs.push(u, 1 - v);
    }
  }
  // Inner surface vertices [cols*rows .. 2*cols*rows - 1]
  const innerOffset = cols * rows;
  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const [px, py, pz] = evalShellPoint(u, v, radius - wallT);
      positions.push(px, py, pz);
      uvs.push(u, 1 - v);
    }
  }

  // Outer dome triangles (CCW outward)
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * cols + iu;
      const b = (iv + 1) * cols + iu;
      const c = (iv + 1) * cols + (iu + 1);
      const d = iv * cols + (iu + 1);
      indices.push(a, b, d, b, c, d);
    }
  }
  // Inner dome triangles (CCW inward)
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = innerOffset + iv * cols + iu;
      const b = innerOffset + (iv + 1) * cols + iu;
      const c = innerOffset + (iv + 1) * cols + (iu + 1);
      const d = innerOffset + iv * cols + (iu + 1);
      indices.push(a, d, b, b, d, c);
    }
  }
  // Stitch bottom rim skirt between outer & inner row segV
  for (let iu = 0; iu < segU; iu++) {
    const oA = segV * cols + iu;
    const oB = segV * cols + (iu + 1);
    const iA = innerOffset + segV * cols + iu;
    const iB = innerOffset + segV * cols + (iu + 1);
    indices.push(oA, iA, oB, oB, iA, iB);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return finalizePbrGeometry(geo, 1.0);
}

/**
 * High-segment revolver cylinder along Y with genuine concave semicircular radial flutes
 * carved inward around the circumference (no boxy external bars).
 */
export function createFlutedCylinderGeometry(
  radius = 0.019,
  length = 0.04,
  fluteCount = 6,
  fluteDepth = 0.0032,
): THREE.BufferGeometry {
  const segR = 72;
  const segH = 14;
  const geo = new THREE.CylinderGeometry(radius, radius, length, segR, segH, false);
  const pos = geo.getAttribute('position');
  const hh = length * 0.5;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const r = Math.hypot(x, z);
    if (r < 0.0001) continue;

    const theta = Math.atan2(z, x);
    const ny = y / hh; // -1 (rear ratchet face) .. +1 (front forcing-cone face)

    // Chamfer front and rear cylinder rims slightly
    const endBevel = THREE.MathUtils.smoothstep(Math.abs(ny), 0.86, 1.0) * 0.0014;

    // Flutes span from ny = -0.35 up to ny = +0.78 along the cylinder body
    const fluteLongMask =
      THREE.MathUtils.smoothstep(ny, -0.42, -0.15) *
      (1 - THREE.MathUtils.smoothstep(ny, 0.58, 0.84));

    const sector = ((theta / (Math.PI * 2)) * fluteCount + fluteCount) % 1;
    const distFromCenter = Math.abs(sector - 0.5) * 2; // 0 at flute center, 1 at rib ridge
    const fluteWidth = 0.56;
    let carve = 0;
    if (distFromCenter < fluteWidth) {
      const u = distFromCenter / fluteWidth;
      carve = Math.sqrt(Math.max(0, 1 - u * u)) * fluteDepth * fluteLongMask;
    }

    // Subtle bolt-stop locking notches near rear band (ny ~ -0.64)
    const notchMask = Math.exp(-Math.pow((ny + 0.64) / 0.07, 2));
    const notchSector = ((theta / (Math.PI * 2)) * fluteCount + fluteCount + 0.5 / fluteCount) % 1;
    const notchCarve = notchSector < 0.14 || notchSector > 0.86 ? 0.0012 * notchMask : 0;

    const targetR = Math.max(0.002, r - endBevel - carve - notchCarve);
    const scale = targetR / r;
    x *= scale;
    z *= scale;
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  return finalizePbrGeometry(geo, 3.0);
}

/**
 * Ergonomic wraparound revolver handle with deep anatomical elliptical palm-swell,
 * curved S-backstrap & 3 finger grooves (muzzle +Z, up +Y).
 */
export function createRevolverGripGeometry(thickness = 0.026): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  // x_2d = +Z muzzle, y_2d = +Y up (nested inside steel backstrap tang so metal spine stays exposed!)
  shape.moveTo(-0.043, 0.063); // Upper rear grip tang
  shape.quadraticCurveTo(-0.064, 0.050, -0.072, 0.014); // Curved palm swell slightly inside steel tang
  shape.quadraticCurveTo(-0.074, -0.005, -0.062, -0.010); // Rounded butt heel
  shape.lineTo(-0.036, -0.010); // Grip bottom toe
  // Contoured frontstrap with 3 subtle finger grooves
  shape.quadraticCurveTo(-0.031, 0.002, -0.036, 0.012);
  shape.quadraticCurveTo(-0.030, 0.022, -0.035, 0.032);
  shape.quadraticCurveTo(-0.029, 0.044, -0.034, 0.056);
  shape.lineTo(-0.026, 0.063);
  shape.closePath();

  const bevel = 0.0068;
  const innerD = Math.max(0.006, thickness - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerD,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.72,
    bevelSegments: 5,
    curveSegments: 12,
  });
  geo.translate(0, 0, -innerD * 0.5);
  geo.rotateY(-Math.PI * 0.5);

  // Subtle palm swell bulge in lower-mid grip
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    const ny = THREE.MathUtils.clamp((y - 0.024) / 0.036, -1, 1);
    const palm = 1 - ny * ny * 0.25;
    x *= 0.80 + palm * 0.22;
    pos.setX(i, x);
  }
  pos.needsUpdate = true;

  return finalizePbrGeometry(geo, 5.0);
}

/**
 * Sculpted heavy-underlug revolver barrel shroud with true daylight ventilated top rib cutouts,
 * recessed ejector-rod channel & tapered nose (muzzle +Z, up +Y).
 */
export function createRevolverBarrelShroudGeometry(
  length = 0.125,
  width = 0.0155,
): THREE.BufferGeometry {
  const startZ = 0.032;
  const endZ = startZ + length;
  const shape = new THREE.Shape();
  // Tall arched Python sight rib top -> beveled muzzle crown -> recessed underlug clearing ejector rod
  shape.moveTo(startZ, 0.1065);
  shape.lineTo(endZ - 0.005, 0.1065);
  shape.quadraticCurveTo(endZ, 0.1045, endZ, 0.097); // Rounded upper rib bevel
  shape.lineTo(endZ, 0.075); // Muzzle face
  shape.quadraticCurveTo(endZ - 0.005, 0.071, endZ - 0.015, 0.071); // Tapered underlug nose
  shape.lineTo(startZ + 0.076, 0.071); // Forward lug covers shroud tip
  shape.quadraticCurveTo(startZ + 0.068, 0.071, startZ + 0.064, 0.0765); // Step up exposing chrome ejector rod!
  shape.lineTo(startZ + 0.006, 0.0765);
  shape.quadraticCurveTo(startZ, 0.077, startZ, 0.082); // Crane recess pocket
  shape.closePath();

  // 4 genuine daylight ventilated sight-rib cutouts completely clear of barrel sleeve (y=0.097..0.1032)
  const ventCount = length > 0.12 ? 4 : 2;
  const ventStep = (length - 0.022) / ventCount;
  for (let v = 0; v < ventCount; v++) {
    const vz0 = startZ + 0.011 + v * ventStep;
    const vz1 = vz0 + ventStep * 0.72;
    const mid = (vz0 + vz1) * 0.5;
    const vent = new THREE.Path();
    vent.moveTo(vz0 + 0.002, 0.103);
    vent.quadraticCurveTo(vz0, 0.100, vz0 + 0.002, 0.0972);
    vent.lineTo(vz1 - 0.002, 0.0972);
    vent.quadraticCurveTo(vz1, 0.100, vz1 - 0.002, 0.103);
    vent.lineTo(mid, 0.103);
    vent.closePath();
    shape.holes.push(vent);
  }

  const bevel = 0.0022;
  const innerD = Math.max(0.004, width - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerD,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments: 3,
    curveSegments: 10,
  });
  geo.translate(0, 0, -innerD * 0.5);
  geo.rotateY(-Math.PI * 0.5);
  return finalizePbrGeometry(geo, 4.0);
}

/**
 * Curved oval revolver trigger guard (muzzle +Z, up +Y).
 */
export function createRevolverTriggerGuardGeometry(thickness = 0.009): THREE.BufferGeometry {
  const outer = new THREE.Shape();
  outer.moveTo(-0.024, 0.067);
  outer.lineTo(0.016, 0.067);
  outer.quadraticCurveTo(0.022, 0.044, -0.002, 0.041);
  outer.quadraticCurveTo(-0.025, 0.043, -0.024, 0.067);
  outer.closePath();

  const hole = new THREE.Path();
  hole.moveTo(-0.018, 0.062);
  hole.quadraticCurveTo(-0.018, 0.048, -0.002, 0.047);
  hole.quadraticCurveTo(0.014, 0.048, 0.010, 0.062);
  hole.closePath();
  outer.holes.push(hole);

  const bevel = 0.0012;
  const innerD = Math.max(0.003, thickness - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(outer, {
    depth: innerD,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.translate(0, 0, -innerD * 0.5);
  geo.rotateY(-Math.PI * 0.5);
  return finalizePbrGeometry(geo, 5.0);
}

/**
 * Contoured cylindrical/faceted precision bolt-action receiver with integral top rail crown
 * and true scalloped right-side ejection port pocket (along +Y).
 */
export function createSniperReceiverGeometry(
  length = 0.215,
  radius = 0.0175,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  // Cross section in (X, Z): top rail crown is at -Z, bottom bedding is at +Z
  const r = radius;
  shape.moveTo(-r * 0.58, -r * 1.15); // Top left optic bridge
  shape.lineTo(r * 0.58, -r * 1.15);  // Top right optic bridge
  shape.lineTo(r * 0.72, -r * 0.78);
  shape.quadraticCurveTo(r * 1.08, -r * 0.1, r * 0.92, r * 0.65); // Faceted right receiver wall
  shape.lineTo(r * 0.55, r * 0.95);
  shape.lineTo(-r * 0.55, r * 0.95); // Flat precision chassis bedding face
  shape.lineTo(-r * 0.92, r * 0.65);
  shape.quadraticCurveTo(-r * 1.08, -r * 0.1, -r * 0.72, -r * 0.78);
  shape.closePath();

  const bevel = 0.0022;
  const innerLen = Math.max(0.04, length - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerLen,
    steps: 36,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 3,
    curveSegments: 12,
  });
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(0, bevel, 0);

  // Carve authentic scalloped ejection port on right action wall (+X) exposing fluted bolt body
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    if (x > r * 0.45 && y > length * 0.30 && y < length * 0.70 && z < r * 0.35 && z > -r * 0.85) {
      const yEnv =
        THREE.MathUtils.smoothstep(y, length * 0.30, length * 0.37) *
        (1 - THREE.MathUtils.smoothstep(y, length * 0.63, length * 0.70));
      const zEnv =
        THREE.MathUtils.smoothstep(z, -r * 0.85, -r * 0.45) *
        (1 - THREE.MathUtils.smoothstep(z, r * 0.05, r * 0.35));
      const cut = yEnv * zEnv;
      x -= cut * 0.0055;
      z += cut * 0.0012;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;

  return finalizePbrGeometry(geo, 3.0);
}

/**
 * Precision aluminum sniper chassis forend U-channel with real carved inward M-LOK slots,
 * angled front slash bevel & flat bipod belly rail (along +Y).
 */
export function createSniperChassisForendGeometry(
  length = 0.34,
  width = 0.042,
  height = 0.036,
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const shape = new THREE.Shape();
  // U-channel cross-section in (X, Z) with subdivided vertical/angled sidewalls so M-LOK slots indent cleanly
  shape.moveTo(-hw * 0.92, -height * 0.25);
  shape.lineTo(-hw * 0.65, -height * 0.25);
  shape.quadraticCurveTo(0, height * 0.22, hw * 0.65, -height * 0.25); // Curved free-float barrel cradle
  shape.lineTo(hw * 0.92, -height * 0.25);
  subdivideShapeEdge(shape, hw * 0.92, -height * 0.25, hw, height * 0.15, 5);
  subdivideShapeEdge(shape, hw, height * 0.15, hw * 0.82, height * 0.68, 5);
  shape.lineTo(hw * 0.45, height * 0.75);
  subdivideShapeEdge(shape, hw * 0.45, height * 0.75, -hw * 0.45, height * 0.75, 4); // Subdivided bottom rail
  shape.lineTo(-hw * 0.82, height * 0.68);
  subdivideShapeEdge(shape, -hw * 0.82, height * 0.68, -hw, height * 0.15, 5);
  subdivideShapeEdge(shape, -hw, height * 0.15, -hw * 0.92, -height * 0.25, 5);
  shape.closePath();

  const bevel = 0.0022;
  const innerLen = Math.max(0.04, length - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerLen,
    steps: 68,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(0, bevel, 0);

  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    const z = pos.getZ(i);

    // Carve 4 real recessed M-LOK stadium slots inward on subdivided side chassis walls (y in [0.055, length-0.035])
    if (Math.abs(x) > hw * 0.76 && z > -height * 0.16 && z < height * 0.48 && y > 0.055 && y < length - 0.035) {
      const pitch = 0.064;
      const localY = (y - 0.055) % pitch;
      if (localY > 0.008 && localY < 0.052) {
        const yEnv =
          THREE.MathUtils.smoothstep(localY, 0.008, 0.013) *
          (1 - THREE.MathUtils.smoothstep(localY, 0.047, 0.052));
        const zEnv =
          THREE.MathUtils.smoothstep(z, -height * 0.16, height * 0.03) *
          (1 - THREE.MathUtils.smoothstep(z, height * 0.30, height * 0.48));
        x -= Math.sign(x) * yEnv * zEnv * 0.0036;
      }
    }

    // Angled 30-degree sleek muzzle slash cut on front end of chassis forend
    if (y > length - 0.028 && z > -height * 0.25) {
      y -= THREE.MathUtils.smoothstep(z, -height * 0.25, height * 0.75) * 0.016;
    }

    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;

  return finalizePbrGeometry(geo, 3.0);
}

/**
 * Machined 3-chamber angled-baffle tactical sniper muzzle brake with real carved gas ports (vertical +Y axis).
 */
export function createSniperMuzzleBrakeGeometry(
  length = 0.072,
  width = 0.032,
  height = 0.022,
): THREE.BufferGeometry {
  // Side profile in (x_2d = +Y_muzzle, y_2d = +X_side) -> rotateZ(PI/2) so +X_2d -> +Y
  const shape = new THREE.Shape();
  const hw = width * 0.5;
  shape.moveTo(0, -hw * 0.68);
  shape.lineTo(0.012, -hw);
  shape.lineTo(length - 0.006, -hw);
  shape.lineTo(length, -hw * 0.75);
  shape.lineTo(length, hw * 0.75);
  shape.lineTo(length - 0.006, hw);
  shape.lineTo(0.012, hw);
  shape.lineTo(0, hw * 0.68);
  shape.closePath();

  // 3 swept angled baffle ports carved through the brake
  for (let b = 0; b < 3; b++) {
    const y0 = 0.016 + b * 0.017;
    const port = new THREE.Path();
    port.moveTo(y0, -hw * 0.55);
    port.lineTo(y0 + 0.009, -hw * 0.68);
    port.lineTo(y0 + 0.009, hw * 0.68);
    port.lineTo(y0, hw * 0.55);
    port.closePath();
    shape.holes.push(port);
  }

  const bevel = 0.0016;
  const innerH = Math.max(0.008, height - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerH,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -innerH * 0.5);
  geo.rotateZ(Math.PI * 0.5);
  return finalizePbrGeometry(geo, 4.0);
}

/**
 * Contoured wraparound bullet security camera sunshield visor hood with angled cheek overhang (extruded along Z).
 */
export function createBulletCameraVisorGeometry(
  radius = 0.044,
  length = 0.145,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const rOut = radius;
  const rIn = radius - 0.0045;
  const startAng = -Math.PI * 0.16;
  const endAng = Math.PI * 1.16;
  const segs = 18;

  for (let i = 0; i <= segs; i++) {
    const a = THREE.MathUtils.lerp(startAng, endAng, i / segs);
    const x = Math.cos(a) * rOut;
    const y = Math.sin(a) * rOut;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  for (let i = segs; i >= 0; i--) {
    const a = THREE.MathUtils.lerp(startAng, endAng, i / segs);
    shape.lineTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
  }
  shape.closePath();

  const bevel = 0.0014;
  const innerLen = Math.max(0.04, length - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerLen,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.75,
    bevelSegments: 2,
    curveSegments: 16,
  });
  geo.translate(0, 0, -innerLen * 0.5);
  return finalizePbrGeometry(geo, 3.0);
}

/**
 * Crescent curved combat trigger shoe centered at (0,0,0) (muzzle +Z, up +Y).
 */
export function createFirearmCurvedTriggerGeometry(
  length = 0.016,
  thickness = 0.0042,
): THREE.BufferGeometry {
  const s = length / 0.016;
  const shape = new THREE.Shape();
  // Side profile in (x = +Z muzzle, y = +Y up)
  shape.moveTo(-0.0015 * s, 0.008 * s);
  shape.lineTo(0.0025 * s, 0.008 * s);
  shape.quadraticCurveTo(-0.0015 * s, 0.0, 0.0045 * s, -0.0075 * s);
  shape.quadraticCurveTo(0.0028 * s, -0.009 * s, 0.0005 * s, -0.0075 * s);
  shape.quadraticCurveTo(-0.0045 * s, -0.001 * s, -0.0015 * s, 0.008 * s);
  shape.closePath();

  const bevel = 0.0007;
  const innerD = Math.max(0.0016, thickness - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerD,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -innerD * 0.5);
  geo.rotateY(-Math.PI * 0.5);
  return finalizePbrGeometry(geo, 6.0);
}

/**
 * Swept RMR "owl-ear" protective optic hood & sculpted deck (muzzle +Z, up +Y).
 */
export function createOpticalRmrHoodGeometry(
  width = 0.024,
  height = 0.016,
  length = 0.036,
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const outer = new THREE.Shape();
  // Cross section looking from front (+Z): U-arch protective hood over optic deck
  outer.moveTo(-hw, 0);
  outer.lineTo(hw, 0);
  outer.lineTo(hw * 0.94, height * 0.72);
  outer.quadraticCurveTo(hw * 0.78, height, hw * 0.42, height * 0.96);
  outer.quadraticCurveTo(0, height * 0.88, -hw * 0.42, height * 0.96);
  outer.quadraticCurveTo(-hw * 0.78, height, -hw * 0.94, height * 0.72);
  outer.closePath();

  // Inner window aperture (clockwise)
  const hole = new THREE.Path();
  const iw = hw * 0.72;
  hole.moveTo(-iw, height * 0.24);
  hole.lineTo(-iw, height * 0.68);
  hole.quadraticCurveTo(0, height * 0.82, iw, height * 0.68);
  hole.lineTo(iw, height * 0.24);
  hole.closePath();
  outer.holes.push(hole);

  const bevel = 0.001;
  const innerLen = Math.max(0.008, length * 0.48);
  const geo = new THREE.ExtrudeGeometry(outer, {
    depth: innerLen,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -innerLen * 0.5);
  return finalizePbrGeometry(geo, 5.0);
}

/**
 * Dovetailed swept combat pistol front or rear sight profile (muzzle +Z, up +Y).
 */
export function createPistolSightProfileGeometry(
  width = 0.0145,
  height = 0.006,
  length = 0.0085,
  isRear = true,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const hl = length * 0.5;
  if (isRear) {
    shape.moveTo(-hl, 0);
    shape.lineTo(hl, 0);
    shape.quadraticCurveTo(hl * 0.55, height, -hl * 0.3, height);
    shape.lineTo(-hl * 0.78, height * 0.95);
    shape.lineTo(-hl, 0);
  } else {
    shape.moveTo(-hl, 0);
    shape.lineTo(hl, 0);
    shape.lineTo(hl * 0.8, height * 0.45);
    shape.lineTo(-hl * 0.45, height);
    shape.lineTo(-hl * 0.9, height);
    shape.lineTo(-hl, 0);
  }
  shape.closePath();

  const bevel = 0.0007;
  const innerW = Math.max(0.002, width - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerW,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.75,
    bevelSegments: 2,
    curveSegments: 6,
  });
  geo.translate(0, 0, -innerW * 0.5);
  geo.rotateY(-Math.PI * 0.5);
  return finalizePbrGeometry(geo, 6.0);
}

/**
 * Continuous CNC-machined 1913 Picatinny T-rail spline running along +Y (optics side -Z)
 * with undercut dovetail flanks and genuine carved transverse recoil slots.
 */
export function createPicatinnyRailBarGeometry(
  length = 0.2,
  width = 0.021,
  height = 0.0085,
  slotPitch = 0.0115,
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const neckW = hw * 0.62;
  const shape = new THREE.Shape();
  // Cross section in (X, Z): bottom stem at +Z, top slotted rail deck at -Z
  shape.moveTo(-neckW, height * 0.5);
  shape.lineTo(neckW, height * 0.5);
  shape.lineTo(neckW, height * 0.05);
  shape.lineTo(hw, -height * 0.2);
  shape.lineTo(hw, -height * 0.48);
  shape.lineTo(hw * 0.85, -height * 0.55);
  shape.lineTo(-hw * 0.85, -height * 0.55);
  shape.lineTo(-hw, -height * 0.48);
  shape.lineTo(-hw, -height * 0.2);
  shape.lineTo(-neckW, height * 0.05);
  shape.closePath();

  const bevel = 0.0007;
  const innerLen = Math.max(0.02, length - bevel * 2);
  const steps = Math.max(24, Math.min(96, Math.round(length / 0.0025)));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerLen,
    steps,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.75,
    bevelSegments: 1,
  });
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(0, bevel, 0);

  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    let z = pos.getZ(i);
    // Carve transverse 1913 recoil slots across top deck (-Z)
    if (z < -height * 0.16 && y > 0.004 && y < length - 0.004) {
      const localY = y % slotPitch;
      if (localY < slotPitch * 0.48) {
        const env =
          THREE.MathUtils.smoothstep(localY, 0, slotPitch * 0.12) *
          (1 - THREE.MathUtils.smoothstep(localY, slotPitch * 0.36, slotPitch * 0.48));
        z += env * (height * 0.38);
      }
    }
    pos.setZ(i, z);
  }
  pos.needsUpdate = true;

  return finalizePbrGeometry(geo, 4.0);
}

/**
 * Machined A2 birdcage slotted flash hider along +Y with wrench collar & carved longitudinal flash ports.
 */
export function createSlottedFlashHiderGeometry(
  outerRadius = 0.0115,
  boreRadius = 0.0052,
  length = 0.046,
  slotCount = 5,
): THREE.BufferGeometry {
  const segR = 48;
  const segH = 18;
  const geo = new THREE.CylinderGeometry(outerRadius, outerRadius, length, segR, segH, false);
  geo.translate(0, length * 0.5, 0);
  const pos = geo.getAttribute('position');

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);

    const r = Math.hypot(x, z);
    if (r < 0.0001) continue;
    const ny = y / length;
    const theta = Math.atan2(z, x);

    // Taper base wrench collar & front crown
    let targetR = r;
    if (ny < 0.18) {
      targetR *= 0.88 + ny * 0.65;
    } else if (ny > 0.92) {
      targetR *= 1 - THREE.MathUtils.smoothstep(ny, 0.92, 1.0) * 0.15;
    }

    // Carve 5 upper/side longitudinal A2 flash ports (bottom solid to prevent dust kickup)
    if (ny > 0.38 && ny < 0.86) {
      const portMask =
        THREE.MathUtils.smoothstep(ny, 0.38, 0.45) *
        (1 - THREE.MathUtils.smoothstep(ny, 0.79, 0.86));
      // Cover ~220 deg upper arc
      if (z < outerRadius * 0.48) {
        const sector = ((theta / (Math.PI * 2)) * slotCount + slotCount) % 1;
        const dist = Math.abs(sector - 0.5) * 2;
        if (dist < 0.46) {
          const carve = (1 - dist / 0.46) * portMask * (outerRadius - boreRadius * 1.15);
          targetR = Math.max(boreRadius * 1.12, targetR - carve);
        }
      }
    }

    const scale = targetR / r;
    pos.setXYZ(i, x * scale, y, z * scale);
  }
  pos.needsUpdate = true;

  return finalizePbrGeometry(geo, 4.0);
}

/**
 * Sculpted low-profile tapered AR-15 gas block profile centered around barrel (+Y axis).
 */
export function createArGasBlockGeometry(
  width = 0.0185,
  length = 0.025,
  height = 0.032,
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw * 0.75, -height * 0.58);
  shape.lineTo(hw * 0.75, -height * 0.58);
  shape.lineTo(hw, -height * 0.15);
  shape.quadraticCurveTo(hw * 0.92, height * 0.42, 0, height * 0.48);
  shape.quadraticCurveTo(-hw * 0.92, height * 0.42, -hw, -height * 0.15);
  shape.closePath();

  const bevel = 0.0014;
  const innerLen = Math.max(0.008, length - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerLen,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(0, bevel, 0);
  return finalizePbrGeometry(geo, 4.0);
}

/**
 * Winged T-handle AR-15 charging handle latch (vertical rack orientation: shaft +Y, wings along X).
 */
export function createArChargingHandleGeometry(
  width = 0.046,
  length = 0.024,
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.quadraticCurveTo(-hw * 0.88, length * 0.45, -hw * 0.34, length * 0.55);
  shape.lineTo(-hw * 0.25, length);
  shape.lineTo(hw * 0.25, length);
  shape.lineTo(hw * 0.34, length * 0.55);
  shape.quadraticCurveTo(hw * 0.88, length * 0.45, hw, 0);
  shape.lineTo(hw * 0.4, -length * 0.22);
  shape.lineTo(-hw * 0.4, -length * 0.22);
  shape.closePath();

  const bevel = 0.0014;
  const innerT = 0.0065;
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerT,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments: 2,
    curveSegments: 6,
  });
  geo.translate(0, 0, -innerT * 0.5);
  return finalizePbrGeometry(geo, 5.0);
}

/**
 * Sculpted swept flip-up BUIS iron sight tower with circular peep aperture on rear sight.
 */
export function createArFlipSightGeometry(
  width = 0.023,
  height = 0.022,
  length = 0.018,
  isRear = true,
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const outer = new THREE.Shape();
  outer.moveTo(-hw, 0);
  outer.lineTo(hw, 0);
  outer.lineTo(hw * 0.85, height * 0.45);
  outer.lineTo(hw * 0.58, height);
  outer.lineTo(-hw * 0.58, height);
  outer.lineTo(-hw * 0.85, height * 0.45);
  outer.closePath();

  const hole = new THREE.Path();
  if (isRear) {
    hole.absarc(0, height * 0.65, width * 0.18, 0, Math.PI * 2, true);
  } else {
    hole.moveTo(-hw * 0.32, height * 0.42);
    hole.lineTo(-hw * 0.28, height * 0.92);
    hole.lineTo(hw * 0.28, height * 0.92);
    hole.lineTo(hw * 0.32, height * 0.42);
    hole.closePath();
  }
  outer.holes.push(hole);

  const bevel = 0.001;
  const innerLen = Math.max(0.005, length - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(outer, {
    depth: innerLen,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.75,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(0, bevel, 0);
  return finalizePbrGeometry(geo, 5.0);
}

/**
 * Contoured Magpul-style curved AR-15 trigger guard bar (vertical rack orientation).
 */
export function createArTriggerGuardGeometry(thickness = 0.011): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  // x_2d = +Y_muzzle (0.272 .. 0.352), y_2d = +Z_underside (0.036 .. 0.062)
  shape.moveTo(0.272, 0.036);
  shape.lineTo(0.280, 0.036);
  shape.quadraticCurveTo(0.305, 0.056, 0.348, 0.044);
  shape.lineTo(0.352, 0.051);
  shape.quadraticCurveTo(0.305, 0.065, 0.272, 0.044);
  shape.closePath();

  const bevel = 0.0014;
  const innerD = Math.max(0.003, thickness - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerD,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments: 2,
    curveSegments: 8,
  });
  return orientVerticalFirearmExtrude(geo, innerD);
}

/**
 * Swept checkered revolver hammer profile with arched thumb spur (muzzle +Z, up +Y).
 */
export function createRevolverHammerGeometry(thickness = 0.0055): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  // Pivot near (0,0) -> arched striking nose (+Z,+Y) -> curved thumb spur (-Z,+Y)
  shape.moveTo(-0.005, -0.006);
  shape.lineTo(0.005, -0.004);
  shape.lineTo(0.007, 0.008);
  shape.quadraticCurveTo(-0.002, 0.012, -0.014, 0.015);
  shape.lineTo(-0.015, 0.011);
  shape.quadraticCurveTo(-0.007, 0.005, -0.005, -0.006);
  shape.closePath();

  const bevel = 0.0008;
  const innerD = Math.max(0.002, thickness - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerD,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -innerD * 0.5);
  geo.rotateY(-Math.PI * 0.5);
  return finalizePbrGeometry(geo, 6.0);
}

/**
 * CNC-machined split-ring tactical scope mount wrapping a cylindrical scope tube
 * with side clamping ears & skeletonized saddle pedestal (tube along +Y, rail at +Z).
 */
export function createScopeRingClampGeometry(
  tubeRadius = 0.0178,
  ringWidth = 0.022,
  saddleHeight = 0.022,
): THREE.BufferGeometry {
  const rOut = tubeRadius + 0.0046;
  const earW = rOut + 0.0052;
  const outer = new THREE.Shape();
  // Start at top-right of scope ring cap -> side clamping ear -> saddle base at +Z -> left ear -> back over top arc
  outer.moveTo(earW, -0.003);
  outer.lineTo(earW, 0.004);
  outer.lineTo(rOut * 0.85, 0.006);
  outer.lineTo(rOut * 0.72, saddleHeight);
  outer.lineTo(-rOut * 0.72, saddleHeight);
  outer.lineTo(-rOut * 0.85, 0.006);
  outer.lineTo(-earW, 0.004);
  outer.lineTo(-earW, -0.003);
  // Top rounded scope ring cap at -y_2d (maps to -Z upward away from rail); saddle extends to +y_2d (+Z rail)
  outer.absarc(0, 0, rOut, Math.PI, Math.PI * 2, false);
  outer.lineTo(earW, -0.003);
  outer.closePath();

  // Inner circular bore hugging scope tube
  const hole = new THREE.Path();
  hole.absarc(0, 0, tubeRadius, 0, Math.PI * 2, true);
  outer.holes.push(hole);

  const bevel = 0.0012;
  const innerLen = Math.max(0.008, ringWidth - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(outer, {
    depth: innerLen,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments: 2,
    curveSegments: 16,
  });
  geo.rotateX(Math.PI * 0.5);
  geo.translate(0, ringWidth * 0.5 - bevel, 0);
  return finalizePbrGeometry(geo, 4.0);
}

/**
 * Curved swept S-profile sniper bolt handle stem connecting receiver action to bolt knob.
 */
export function createSweptBoltHandleGeometry(): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.006, 0.302, -0.002),
    new THREE.Vector3(0.024, 0.292, 0.001),
    new THREE.Vector3(0.038, 0.278, 0.006),
    new THREE.Vector3(0.051, 0.264, 0.011),
  ]);
  const geo = new THREE.TubeGeometry(curve, 16, 0.0044, 12, false);
  return finalizePbrGeometry(geo, 4.0);
}

/**
 * Machined teardrop fluted tactical bolt knob seated around origin along Y.
 */
export function createTacticalBoltKnobGeometry(
  maxRadius = 0.0098,
  length = 0.025,
): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0),
    new THREE.Vector2(maxRadius * 0.44, 0),
    new THREE.Vector2(maxRadius * 0.56, length * 0.22),
    new THREE.Vector2(maxRadius, length * 0.62),
    new THREE.Vector2(maxRadius * 0.82, length * 0.88),
    new THREE.Vector2(maxRadius * 0.34, length),
    new THREE.Vector2(0.0, length),
  ];
  const geo = new THREE.LatheGeometry(pts, 20);
  // Carve subtle tactical grip rings
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    if (y > length * 0.35 && y < length * 0.8) {
      const groove = Math.sin(((y - length * 0.35) / (length * 0.45)) * Math.PI * 6) * 0.0008;
      const r = Math.hypot(x, z);
      if (r > 0.001) {
        const s = (r - groove) / r;
        x *= s;
        z *= s;
      }
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  return finalizePbrGeometry(geo, 4.0);
}

/**
 * Ribbed precision steel/polymer AICS sniper box magazine with carved vertical stiffening flutes.
 */
export function createTaperedAicsMagGeometry(
  width = 0.022,
  depth = 0.088,
  height = 0.068,
): THREE.BufferGeometry {
  const geo = createChamferedBoxGeometry(width, height, depth, 0.0032, 2);
  const pos = geo.getAttribute('position');
  const hw = width * 0.5;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // Subtle front-to-rear taper and central reinforcement channel on sides
    if (Math.abs(x) > hw * 0.7 && Math.abs(z) < depth * 0.34 && Math.abs(y) < height * 0.34) {
      const flute = Math.cos((z / (depth * 0.34)) * Math.PI * 1.5);
      x -= Math.sign(x) * Math.max(0, flute) * 0.0014;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  return finalizePbrGeometry(geo, 3.0);
}

/**
 * Stamped steel AK-47/74 receiver with tapered front trunnion & carved oval magazine dimples (along +Y).
 */
export function createAkStockGeometry(thickness = 0.032): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  // x_2d = +Y_muzzle (0.014 .. 0.236), y_2d = +Z_underside (-0.010 .. +0.088)
  shape.moveTo(0.014, -0.008); // Butt heel top
  shape.lineTo(0.236, -0.002); // Upper trunnion comb straight line
  shape.lineTo(0.236, 0.028);  // Receiver trunnion bottom
  shape.lineTo(0.022, 0.088);  // Straight slanted AK belly edge to butt toe
  shape.lineTo(0.014, 0.086);
  shape.closePath();

  const bevel = 0.0042;
  const innerD = Math.max(0.01, thickness - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerD,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 3,
    curveSegments: 6,
  });
  const result = orientVerticalFirearmExtrude(geo, innerD);
  const uv = result.getAttribute('uv');
  if (uv) {
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getY(i), uv.getX(i));
    }
    uv.needsUpdate = true;
  }
  return result;
}

/**
 * Stamped steel AK-47/74 receiver with tapered front trunnion, carved oval magwell dimples,
 * and right-side bolt-carrier ejection recess (along +Y).
 */
export function createAkReceiverGeometry(
  length = 0.215,
  width = 0.032,
  height = 0.034,
): THREE.BufferGeometry {
  const geo = createChamferedBoxGeometry(width, length, height, 0.0032, 2);
  const pos = geo.getAttribute('position');
  const hw = width * 0.5;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    // Taper front barrel trunnion section slightly
    if (y > length * 0.32) {
      const m = THREE.MathUtils.smoothstep(y, length * 0.32, length * 0.5);
      x *= 1 - m * 0.08;
      if (z > 0) z -= m * 0.003;
    }
    // Carve authentic oval stamped AK magwell dimples on both flanks
    if (Math.abs(x) > hw * 0.72 && Math.abs(y - 0.015) < 0.022 && Math.abs(z - 0.003) < 0.009) {
      const dy = (y - 0.015) / 0.022;
      const dz = (z - 0.003) / 0.009;
      const d = dy * dy + dz * dz;
      if (d < 1) {
        x -= Math.sign(x) * (1 - d) * 0.0024;
      }
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  return finalizePbrGeometry(geo, 3.0);
}

/**
 * Arched stamped AKM/AK-74 top dust cover with 3 longitudinal stiffening ribs (along +Y).
 */
export function createAkDustCoverGeometry(
  length = 0.205,
  width = 0.031,
  height = 0.022,
): THREE.BufferGeometry {
  const geo = createArUpperCrownGeometry(length, width, height);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    // Add 3 transverse stamped AKM stiffening ribs across arched crown
    if (z < -0.003 && y > 0.035 && y < length - 0.025) {
      for (const ry of [0.068, 0.112, 0.156]) {
        const d = Math.abs(y - ry);
        if (d < 0.008) {
          const ridge = (1 - d / 0.008) * Math.max(0, 1 - Math.abs(x) / (width * 0.45));
          z -= ridge * 0.0022;
        }
      }
    }
    pos.setZ(i, z);
  }
  pos.needsUpdate = true;
  return finalizePbrGeometry(geo, 3.0);
}

/**
 * Contoured laminated wood AK palmswell lower handguard with sleek profile & longitudinal wood-grain UVs (along +Y).
 */
export function createAkHandguardGeometry(
  length = 0.145,
  width = 0.030,
  height = 0.028,
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(0.015, 0.015, length, 24, 18, false);
  const pos = geo.getAttribute('position');
  const hh = length * 0.5;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);

    const ny = y / hh; // -1 (receiver) .. +1 (retainer cap)
    // Classic AK handguard tapers toward muzzle cap, swells gently in center
    const swell =
      1 +
      Math.sin(THREE.MathUtils.clamp((ny + 1) * 0.5, 0, 1) * Math.PI) * 0.14 -
      THREE.MathUtils.smoothstep(ny, 0.2, 1.0) * 0.16;
    if (z < 0) z *= 0.62;
    x *= (width / 0.030) * swell;
    z *= (height / 0.030) * swell;

    // Horizontal palmswell grip grooves along flanks
    if (Math.abs(x) > width * 0.34 && Math.abs(ny) < 0.68 && Math.abs(z) < height * 0.22) {
      const flute = Math.max(0, Math.cos((z / (height * 0.22)) * Math.PI * 0.5));
      x -= Math.sign(x) * flute * 0.0020;
    }

    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  const result = finalizePbrGeometry(geo, 3.0);
  // Orient walnut wood grain longitudinally along the +Y barrel axis
  const uv = result.getAttribute('uv');
  if (uv) {
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getY(i), uv.getX(i));
    }
    uv.needsUpdate = true;
  }
  return result;
}

/**
 * Authentic hooded AK-47/74 A-frame front sight tower with swept protective ears & bayonet lug (vertical rack orientation).
 */
export function createAkFrontSightTowerGeometry(thickness = 0.015): THREE.BufferGeometry {
  const outer = new THREE.Shape();
  // x_2d = +Y_muzzle (-0.014 .. +0.014), y_2d = +Z_underside (-0.032 .. +0.018)
  outer.moveTo(-0.014, 0.014); // Rear bottom cleaning rod collar
  outer.lineTo(-0.008, -0.022); // Swept sight post rise
  outer.lineTo(-0.005, -0.032); // Rear sight hood ear
  outer.lineTo(0.005, -0.032);  // Front sight hood ear
  outer.lineTo(0.010, -0.016);
  outer.lineTo(0.013, 0.014);   // Bayonet lug front
  outer.lineTo(0.004, 0.017);
  outer.lineTo(-0.010, 0.017);
  outer.closePath();

  const bevel = 0.0014;
  const innerD = Math.max(0.004, thickness - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(outer, {
    depth: innerD,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments: 2,
    curveSegments: 6,
  });
  return orientVerticalFirearmExtrude(geo, innerD);
}

/**
 * Iconic 45-degree sloped AK gas block collar with cleaning-rod loop (vertical rack orientation).
 */
export function createAkGasBlockGeometry(thickness = 0.015): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.013, 0.014);
  shape.lineTo(-0.006, -0.016);
  shape.lineTo(0.008, -0.016);
  shape.lineTo(0.013, 0.008);
  shape.lineTo(0.013, 0.016);
  shape.lineTo(-0.013, 0.016);
  shape.closePath();

  const bevel = 0.0014;
  const innerD = Math.max(0.004, thickness - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerD,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments: 2,
  });
  return orientVerticalFirearmExtrude(geo, innerD);
}

/**
 * Dual-chamber AK-74 muzzle brake with stepped expansion collar & carved side gas-vent flats (along +Y).
 */
export function createAkMuzzleBrakeGeometry(
  radius = 0.013,
  length = 0.068,
): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.0045, 0),
    new THREE.Vector2(radius * 0.88, 0),
    new THREE.Vector2(radius * 0.88, length * 0.22),
    new THREE.Vector2(radius, length * 0.28),
    new THREE.Vector2(radius, length * 0.62),
    new THREE.Vector2(radius * 0.84, length * 0.66),
    new THREE.Vector2(radius * 0.98, length * 0.72),
    new THREE.Vector2(radius * 0.98, length * 0.96),
    new THREE.Vector2(radius * 0.78, length),
    new THREE.Vector2(0.0045, length),
  ];
  const geo = new THREE.LatheGeometry(pts, 28);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    // Carve dual side vent flats & upper zigzag recoil ports
    if (y > length * 0.32 && y < length * 0.60 && Math.abs(x) > radius * 0.65 && Math.abs(z) < radius * 0.55) {
      x *= 0.68;
    }
    if (y > length * 0.72 && y < length * 0.92 && Math.abs(x) > radius * 0.65 && Math.abs(z) < radius * 0.55) {
      x *= 0.68;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  return finalizePbrGeometry(geo, 4.0);
}

/**
 * Unified rounded-crown steel shotgun receiver housing with recessed right-side ejection port pocket (along +Y).
 */
export function createShotgunReceiverGeometry(
  length = 0.202,
  width = 0.035,
  height = 0.050,
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const shape = new THREE.Shape();
  // Cross section in (X, Z): top spine at -Z, bottom loading port at +Z
  shape.moveTo(-hw * 0.84, hh * 0.86);
  shape.lineTo(hw * 0.84, hh * 0.86);
  shape.quadraticCurveTo(hw, hh * 0.86, hw, hh * 0.50);
  shape.lineTo(hw, -hh * 0.35);
  shape.quadraticCurveTo(hw * 0.92, -hh, 0, -hh);
  shape.quadraticCurveTo(-hw * 0.92, -hh, -hw, -hh * 0.35);
  shape.lineTo(-hw, hh * 0.50);
  shape.quadraticCurveTo(-hw, hh * 0.86, -hw * 0.84, hh * 0.86);
  shape.closePath();

  const bevel = 0.0032;
  const innerLen = Math.max(0.04, length - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerLen,
    steps: 36,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 3,
    curveSegments: 12,
  });
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(0, bevel, 0);

  // Carve right-side ejection port window (+X) exposing chrome bolt carrier
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (x > hw * 0.4 && y > length * 0.38 && y < length * 0.78 && z > -hh * 0.58 && z < hh * 0.16) {
      const yEnv =
        THREE.MathUtils.smoothstep(y, length * 0.38, length * 0.45) *
        (1 - THREE.MathUtils.smoothstep(y, length * 0.71, length * 0.78));
      const zEnv =
        THREE.MathUtils.smoothstep(z, -hh * 0.58, -hh * 0.32) *
        (1 - THREE.MathUtils.smoothstep(z, -hh * 0.04, hh * 0.16));
      x -= yEnv * zEnv * 0.0052;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;

  return finalizePbrGeometry(geo, 3.0);
}

/**
 * Single lathed ergonomic corncob ribbed shotgun pump forend with 14 crisp shallow tactile grooves (along +Y).
 */
export function createShotgunPumpForendGeometry(
  length = 0.165,
  radius = 0.0205,
): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0114, 0),
    new THREE.Vector2(radius * 0.82, 0.003),
    new THREE.Vector2(radius * 0.94, 0.011),
  ];
  const grooveCount = 13;
  const startY = 0.016;
  const spanY = length - 0.032;
  const segs = grooveCount * 5;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const y = startY + t * spanY;
    const wave = Math.sin(t * grooveCount * Math.PI * 2);
    const swell = Math.sin(t * Math.PI) * 0.0012;
    const r = radius + swell + wave * 0.0009;
    pts.push(new THREE.Vector2(r, y));
  }
  pts.push(
    new THREE.Vector2(radius * 0.94, length - 0.011),
    new THREE.Vector2(radius * 0.82, length - 0.003),
    new THREE.Vector2(0.0114, length),
  );
  const geo = new THREE.LatheGeometry(pts, 26);
  const result = finalizePbrGeometry(geo, 3.0);
  const uv = result.getAttribute('uv');
  if (uv) {
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getY(i), uv.getX(i));
    }
    uv.needsUpdate = true;
  }
  return result;
}

/**
 * Perforated half-wrap steel shotgun barrel heatshield with real carved oval cooling slots (along +Y).
 */
export function createShotgunHeatshieldGeometry(
  length = 0.285,
  outerRadius = 0.0156,
): THREE.BufferGeometry {
  const innerRadius = outerRadius - 0.0022;
  const shape = new THREE.Shape();
  // Wrap upper ~230 deg around barrel (-Z is top sighting spine)
  const startA = -Math.PI * 0.12;
  const endA = Math.PI * 1.12;
  const segs = 22;
  for (let i = 0; i <= segs; i++) {
    const a = THREE.MathUtils.lerp(startA, endA, i / segs);
    const x = Math.cos(a) * outerRadius;
    const z = -Math.sin(a) * outerRadius;
    if (i === 0) shape.moveTo(x, z);
    else shape.lineTo(x, z);
  }
  for (let i = segs; i >= 0; i--) {
    const a = THREE.MathUtils.lerp(startA, endA, i / segs);
    shape.lineTo(Math.cos(a) * innerRadius, -Math.sin(a) * innerRadius);
  }
  shape.closePath();

  const bevel = 0.0008;
  const innerLen = Math.max(0.04, length - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerLen,
    steps: 44,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.7,
    bevelSegments: 1,
  });
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(0, bevel, 0);

  // Carve staggered oval cooling vent recesses on upper flanks
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > outerRadius * 0.9 && y > 0.022 && y < length - 0.022 && z < 0.002 && Math.abs(x) > 0.004) {
      const pitch = 0.024;
      const ly = (y - 0.022) % pitch;
      if (ly > 0.004 && ly < 0.019) {
        const yEnv = THREE.MathUtils.smoothstep(ly, 0.004, 0.008) * (1 - THREE.MathUtils.smoothstep(ly, 0.015, 0.019));
        const s = Math.max(innerRadius, r - yEnv * 0.0026) / r;
        x *= s;
        z *= s;
      }
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;

  return finalizePbrGeometry(geo, 3.5);
}

/**
 * Figure-8 contoured shotgun barrel-to-magazine-tube clamp wrapping both tubes cleanly (along +Y).
 */
export function createShotgunBarrelClampGeometry(
  centerDist = 0.026,
  barrelR = 0.0124,
  tubeR = 0.0118,
  length = 0.022,
): THREE.BufferGeometry {
  const halfD = centerDist * 0.5;
  const bOut = barrelR + 0.0032;
  const tOut = tubeR + 0.0032;
  const outer = new THREE.Shape();
  // Cross section in (X, Z): barrel at -Z (-halfD), mag tube at +Z (+halfD)
  outer.absarc(0, -halfD, bOut, Math.PI, 0, true);
  outer.quadraticCurveTo(bOut * 0.72, 0, tOut, halfD);
  outer.absarc(0, halfD, tOut, 0, Math.PI, true);
  outer.quadraticCurveTo(-bOut * 0.72, 0, -bOut, -halfD);
  outer.closePath();

  const bHole = new THREE.Path();
  bHole.absarc(0, -halfD, barrelR * 0.94, 0, Math.PI * 2, true);
  outer.holes.push(bHole);

  const tHole = new THREE.Path();
  tHole.absarc(0, halfD, tubeR * 0.94, 0, Math.PI * 2, true);
  outer.holes.push(tHole);

  const bevel = 0.0012;
  const innerLen = Math.max(0.006, length - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(outer, {
    depth: innerLen,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments: 2,
    curveSegments: 12,
  });
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(0, -length * 0.5 + bevel, 0);
  return finalizePbrGeometry(geo, 4.0);
}

/**
 * Contoured concave shoulder recoil buttpad with rounded heel & toe (vertical rack orientation: thickness along +Y, height along Z).
 */
export function createCurvedButtPadGeometry(
  width = 0.036,
  height = 0.106,
  thickness = 0.018,
): THREE.BufferGeometry {
  const hh = height * 0.5;
  const shape = new THREE.Shape();
  // Profile in (x_2d = +Y forward into stock, y_2d = +Z heel-to-toe)
  shape.moveTo(0, -hh * 0.92);
  shape.quadraticCurveTo(0.005, -hh, thickness, -hh * 0.92);
  shape.lineTo(thickness, hh * 0.92);
  shape.quadraticCurveTo(0.005, hh, 0, hh * 0.92);
  // Gently concave shoulder contact pocket
  shape.quadraticCurveTo(thickness * 0.34, 0, 0, -hh * 0.92);
  shape.closePath();

  const bevel = 0.0052;
  const innerW = Math.max(0.01, width - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerW,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.75,
    bevelSegments: 4,
    curveSegments: 10,
  });
  return orientVerticalFirearmExtrude(geo, innerW);
}

/**
 * Swept sculpted next-gen gaming console side-plate fin (vertical tower along +Y, front along +Z).
 * Features curved overhanging upper wing tip and tapered waist.
 */
export function createConsoleFinShellGeometry(
  height = 0.36,
  depth = 0.24,
  thickness = 0.011,
): THREE.BufferGeometry {
  const hd = depth * 0.5;
  const shape = new THREE.Shape();
  // Profile in (x_2d = Z front-to-back, y_2d = Y height 0..height)
  shape.moveTo(-hd * 0.88, 0.0);
  shape.lineTo(hd * 0.86, 0.0);
  // Sweeping concave belly flaring outward into upper collar tip
  shape.quadraticCurveTo(hd * 0.78, height * 0.45, hd * 1.06, height * 0.96);
  shape.quadraticCurveTo(hd * 0.98, height * 1.01, hd * 0.84, height * 1.0);
  // Subtle S-curve crown to rear upper wing tip
  shape.quadraticCurveTo(0, height * 0.95, -hd * 0.86, height * 0.99);
  shape.quadraticCurveTo(-hd * 1.04, height * 0.96, -hd * 0.94, height * 0.62);
  shape.quadraticCurveTo(-hd * 0.84, height * 0.28, -hd * 0.88, 0.0);
  shape.closePath();

  const bevel = Math.min(0.0028, thickness * 0.26);
  const innerT = Math.max(0.003, thickness - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerT,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 3,
    curveSegments: 14,
  });
  // Rotate so x_2d -> +Z, y_2d -> +Y, extrude depth along X centered at 0
  geo.translate(0, 0, -innerT * 0.5);
  geo.rotateY(Math.PI * 0.5);
  return finalizePbrGeometry(geo, 3.0);
}

/**
 * Ergonomic swept dual-horn wireless gamepad controller shell (lying flat in XZ, shoulder triggers at -Z, grip tips at +Z).
 */
export function createGamepadShellGeometry(
  width = 0.156,
  height = 0.036,
  depth = 0.104,
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const hd = depth * 0.5;
  const shape = new THREE.Shape();
  // Shape in (X, -Z) so after rotateX(-PI/2) top shoulders face -Z and grips sweep to +Z
  shape.moveTo(-hw * 0.46, hd * 0.88);
  // Recessed center USB/lightbar bridge
  shape.quadraticCurveTo(0, hd * 0.78, hw * 0.46, hd * 0.88);
  // Right shoulder curve into flared grip horn
  shape.quadraticCurveTo(hw * 0.82, hd * 0.86, hw * 0.94, hd * 0.18);
  shape.quadraticCurveTo(hw * 1.04, -hd * 0.58, hw * 0.84, -hd * 0.96);
  // Rounded right grip pommel tip
  shape.quadraticCurveTo(hw * 0.66, -hd * 1.04, hw * 0.52, -hd * 0.72);
  // Inner palm curve back to center belly
  shape.quadraticCurveTo(hw * 0.34, -hd * 0.32, 0, -hd * 0.36);
  shape.quadraticCurveTo(-hw * 0.34, -hd * 0.32, -hw * 0.52, -hd * 0.72);
  // Left grip pommel & outer flank back to left shoulder
  shape.quadraticCurveTo(-hw * 0.66, -hd * 1.04, -hw * 0.84, -hd * 0.96);
  shape.quadraticCurveTo(-hw * 1.04, -hd * 0.58, -hw * 0.94, hd * 0.18);
  shape.quadraticCurveTo(-hw * 0.82, hd * 0.86, -hw * 0.46, hd * 0.88);
  shape.closePath();

  const bevel = Math.min(0.011, height * 0.32);
  const innerH = Math.max(0.008, height - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerH,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.88,
    bevelSegments: 4,
    curveSegments: 14,
  });
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(0, bevel, 0);
  return finalizePbrGeometry(geo, 4.0);
}

/**
 * Sculpted pro DSLR magnesium camera body seated at y=0 (front lens mount faces +Z, right-hand curved finger grip on -X).
 */
export function createDslrBodyGeometry(
  width = 0.142,
  height = 0.106,
  depth = 0.068,
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const hd = depth * 0.5;
  // Horizontal plan silhouette in (X, -Z) so rotateX(-PI/2) places front grip bulge at +Z on -X side
  const plan = new THREE.Shape();
  plan.moveTo(-hw * 0.92, hd * 0.65);
  plan.lineTo(-hw, hd * 0.42);
  plan.lineTo(-hw, -hd * 0.32);
  plan.quadraticCurveTo(-hw * 1.02, -hd * 0.92, -hw * 0.78, -hd * 0.98);
  plan.quadraticCurveTo(-hw * 0.48, -hd * 0.96, -hw * 0.32, -hd * 0.44);
  // Flat front lens-mount face toward +Z (-y_2d)
  plan.lineTo(hw * 0.82, -hd * 0.44);
  plan.quadraticCurveTo(hw, -hd * 0.44, hw, -hd * 0.24);
  plan.lineTo(hw, hd * 0.42);
  plan.quadraticCurveTo(hw, hd * 0.65, hw * 0.92, hd * 0.65);
  plan.closePath();

  const bevel = 0.006;
  const innerH = Math.max(0.02, height * 0.74 - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(plan, {
    depth: innerH,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments: 3,
    curveSegments: 12,
  });
  geo.rotateX(-Math.PI * 0.5);
  geo.computeBoundingBox();
  if (geo.boundingBox) {
    geo.translate(0, -geo.boundingBox.min.y, 0);
  }
  return finalizePbrGeometry(geo, 3.0);
}

/**
 * Ultra-slim rounded-corner CNC unibody tablet/display slate centered in X/Y with chamfered perimeter (thickness along Z).
 */
export function createRoundedTabletChassisGeometry(
  width = 0.28,
  height = 0.21,
  thickness = 0.007,
  cornerRadius = 0.014,
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const r = Math.min(cornerRadius, hw * 0.4, hh * 0.4);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  shape.closePath();

  const bevel = Math.min(0.0018, thickness * 0.25);
  const innerT = Math.max(0.0018, thickness - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerT,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.translate(0, 0, -innerT * 0.5);
  return finalizePbrGeometry(geo, 3.0);
}

/**
 * Machined unibody tapered laptop lower wedge chassis seated at y=0 (rear hinge along -Z, front thumb-scoop along +Z).
 */
export function createLaptopWedgeBaseGeometry(
  width = 0.355,
  depth = 0.245,
  rearHeight = 0.014,
  frontHeight = 0.009,
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const hd = depth * 0.5;
  const r = 0.012;
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
  shape.closePath();

  const bevel = 0.0022;
  const innerH = Math.max(0.004, rearHeight - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerH,
    steps: 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(0, bevel, 0);

  // Subtle unibody taper from rearHeight (-Z) to frontHeight (+Z) + front lid thumb scoop
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    let y = pos.getY(i);
    const z = pos.getZ(i);
    const tZ = THREE.MathUtils.clamp((z + hd) / depth, 0, 1); // 0 rear .. 1 front
    const localMaxH = THREE.MathUtils.lerp(rearHeight, frontHeight, tZ);
    y *= localMaxH / rearHeight;
    // Carved front thumb-scoop lip notch
    if (y > localMaxH * 0.58 && z > hd * 0.86 && Math.abs(x) < 0.036) {
      const scoop = (1 - Math.abs(x) / 0.036) * THREE.MathUtils.smoothstep(z, hd * 0.86, hd);
      y -= scoop * 0.0032;
    }
    pos.setY(i, y);
  }
  pos.needsUpdate = true;
  return finalizePbrGeometry(geo, 3.0);
}

/**
 * Curved cushioned over-ear headphone arch band (spans X from -radius to +radius, peak at +Y).
 */
export function createOverEarHeadphoneBandGeometry(
  radius = 0.088,
  tubeRadius = 0.0085,
): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  const count = 18;
  for (let i = 0; i <= count; i++) {
    const a = -0.15 + (i / count) * (Math.PI + 0.3);
    pts.push(new THREE.Vector3(-Math.cos(a) * radius, Math.sin(a) * radius * 1.12, 0));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, 24, tubeRadius, 12, false);
  return finalizePbrGeometry(geo, 2.5);
}

/**
 * Smooth braided liquid-cooling AIO tube hose connecting pump block to radiator inside a gaming PC.
 */
export function createAioCoolerTubeGeometry(
  start: [number, number, number],
  ctrl1: [number, number, number],
  ctrl2: [number, number, number],
  end: [number, number, number],
  radius = 0.0062,
): THREE.BufferGeometry {
  const curve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(...start),
    new THREE.Vector3(...ctrl1),
    new THREE.Vector3(...ctrl2),
    new THREE.Vector3(...end),
  );
  const geo = new THREE.TubeGeometry(curve, 24, radius, 12, false);
  return finalizePbrGeometry(geo, 2.5);
}

/**
 * Contoured double-cutaway S-style electric guitar body seated at y=0 (thickness centered along Z).
 */
export function createElectricGuitarBodyGeometry(
  width = 0.31,
  height = 0.39,
  thickness = 0.044,
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const shape = new THREE.Shape();
  // Bottom rounded bout around y=0..height
  shape.moveTo(0, 0.006);
  shape.bezierCurveTo(hw * 0.65, 0.004, hw, 0.055, hw * 0.96, height * 0.32);
  // Narrow waist curve -> lower cutaway horn (treble side +X)
  shape.bezierCurveTo(hw * 0.88, height * 0.48, hw * 0.62, height * 0.56, hw * 0.72, height * 0.70);
  shape.bezierCurveTo(hw * 0.82, height * 0.84, hw * 0.62, height * 0.89, hw * 0.52, height * 0.82);
  shape.quadraticCurveTo(hw * 0.36, height * 0.70, hw * 0.20, height * 0.78);
  // Neck pocket shelf
  shape.lineTo(-hw * 0.20, height * 0.78);
  // Longer upper cutaway horn (bass side -X)
  shape.quadraticCurveTo(-hw * 0.34, height * 0.72, -hw * 0.50, height * 0.96);
  shape.bezierCurveTo(-hw * 0.64, height * 1.03, -hw * 0.82, height * 0.94, -hw * 0.72, height * 0.74);
  shape.bezierCurveTo(-hw * 0.60, height * 0.56, -hw * 0.90, height * 0.46, -hw * 0.96, height * 0.32);
  shape.bezierCurveTo(-hw, 0.055, -hw * 0.65, 0.004, 0, 0.006);
  shape.closePath();

  const bevel = 0.0065;
  const innerT = Math.max(0.012, thickness - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerT,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 4,
    curveSegments: 16,
  });
  geo.translate(0, 0, -innerT * 0.5);
  geo.computeBoundingBox();
  if (geo.boundingBox) {
    geo.translate(0, -geo.boundingBox.min.y, 0);
  }
  return finalizePbrGeometry(geo, 3.0);
}

/**
 * Tapered 6-in-line contoured electric guitar headstock starting at neck nut y=0 rising along +Y.
 */
export function createGuitarHeadstockGeometry(thickness = 0.015): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.021, 0);
  shape.lineTo(0.021, 0);
  shape.quadraticCurveTo(0.025, 0.045, 0.019, 0.135);
  shape.quadraticCurveTo(0.012, 0.168, -0.014, 0.168);
  shape.quadraticCurveTo(-0.044, 0.162, -0.042, 0.124);
  shape.quadraticCurveTo(-0.036, 0.056, -0.021, 0);
  shape.closePath();

  const bevel = 0.0022;
  const innerT = Math.max(0.005, thickness - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerT,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 3,
    curveSegments: 10,
  });
  geo.translate(0, 0, -innerT * 0.5);
  return finalizePbrGeometry(geo, 4.0);
}

/**
 * Ergonomic pistol-grip cordless brushless hammer-drill housing seated above battery base at y=0 (chuck faces +Z).
 */
export function createCordlessDrillBodyGeometry(thickness = 0.054): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  // Profile in (x_2d = +Z chuck forward, y_2d = +Y up)
  shape.moveTo(-0.046, 0.036); // Battery shoe top rear
  shape.lineTo(0.032, 0.036);  // Battery shoe top front
  shape.quadraticCurveTo(0.024, 0.072, 0.030, 0.118); // Front trigger finger recess
  shape.lineTo(0.068, 0.122);  // Front gearbox nose collar
  shape.quadraticCurveTo(0.076, 0.146, 0.066, 0.172); // Upper nose
  shape.lineTo(-0.088, 0.168); // Top motor spine back
  shape.quadraticCurveTo(-0.104, 0.144, -0.088, 0.122); // Rounded rear brushless cap
  shape.quadraticCurveTo(-0.046, 0.118, -0.040, 0.092); // Rear thumb web
  shape.lineTo(-0.046, 0.036);
  shape.closePath();

  const bevel = 0.008;
  const innerD = Math.max(0.016, thickness - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerD,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.82,
    bevelSegments: 4,
    curveSegments: 12,
  });
  geo.translate(0, 0, -innerD * 0.5);
  geo.rotateY(-Math.PI * 0.5);
  return finalizePbrGeometry(geo, 4.0);
}

/**
 * Contoured high-top collector sneaker upper & cupsole profile seated at y=0 (toe faces +Z).
 */
export function createSneakerSilhouetteGeometry(
  width = 0.096,
  length = 0.256,
  height = 0.132,
): THREE.BufferGeometry {
  const hl = length * 0.5;
  const shape = new THREE.Shape();
  // Side profile in (x_2d = +Z toe forward, y_2d = +Y up)
  shape.moveTo(-hl, 0.006);
  shape.lineTo(hl * 0.94, 0.006);
  // Rounded curved toe bumper -> sloped laced vamp -> high ankle collar -> contoured heel
  shape.quadraticCurveTo(hl * 1.04, 0.022, hl * 0.96, 0.044);
  shape.quadraticCurveTo(hl * 0.56, 0.056, hl * 0.16, height * 0.82);
  shape.quadraticCurveTo(-hl * 0.02, height, -hl * 0.24, height * 0.98);
  shape.quadraticCurveTo(-hl * 0.64, height * 0.94, -hl * 0.88, height * 0.72);
  shape.quadraticCurveTo(-hl * 1.02, height * 0.38, -hl, 0.006);
  shape.closePath();

  const bevel = 0.011;
  const innerW = Math.max(0.028, width - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerW,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 4,
    curveSegments: 14,
  });
  geo.translate(0, 0, -innerW * 0.5);
  geo.rotateY(-Math.PI * 0.5);
  geo.computeBoundingBox();
  if (geo.boundingBox) {
    geo.translate(0, -geo.boundingBox.min.y, 0);
  }
  return finalizePbrGeometry(geo, 4.0);
}

/**
 * Exponentially flared spun brass trumpet horn bell along +Y (mouth throat y=0, bell flare y=length).
 */
export function createTrumpetBellGeometry(
  length = 0.21,
  bellRadius = 0.058,
): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const segs = 16;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const r = 0.0062 + Math.pow(t, 3.2) * (bellRadius - 0.0062);
    pts.push(new THREE.Vector2(r, t * length));
  }
  // Rolled brass rim lip & inner throat wall return
  pts.push(
    new THREE.Vector2(bellRadius + 0.0022, length - 0.001),
    new THREE.Vector2(bellRadius - 0.0028, length),
    new THREE.Vector2(bellRadius * 0.52, length - 0.026),
    new THREE.Vector2(0.0045, 0.01),
  );
  const geo = new THREE.LatheGeometry(pts, 28);
  return finalizePbrGeometry(geo, 4.0);
}

/**
 * Cast-aluminum 5-spoke swivel chair spider base seated at y=0 (caster socket tips at outer radius, central gas-lift hub).
 */
export function createSwivelStarBaseGeometry(
  radius = 0.305,
  hubHeight = 0.044,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const armCount = 5;
  const rHub = 0.048;
  const tipHalfAng = 0.072;
  const rootHalfAng = 0.34;

  for (let i = 0; i < armCount; i++) {
    const a = (i / armCount) * Math.PI * 2;
    const aLeftRoot = a - rootHalfAng;
    const aLeftTip = a - tipHalfAng;
    const aRightTip = a + tipHalfAng;
    const aRightRoot = a + rootHalfAng;

    const p0x = Math.cos(aLeftRoot) * rHub;
    const p0y = Math.sin(aLeftRoot) * rHub;
    if (i === 0) {
      shape.moveTo(p0x, p0y);
    } else {
      shape.lineTo(p0x, p0y);
    }
    shape.quadraticCurveTo(
      Math.cos(aLeftTip) * radius * 0.55,
      Math.sin(aLeftTip) * radius * 0.55,
      Math.cos(aLeftTip) * (radius - 0.014),
      Math.sin(aLeftTip) * (radius - 0.014),
    );
    shape.quadraticCurveTo(
      Math.cos(a) * (radius + 0.006),
      Math.sin(a) * (radius + 0.006),
      Math.cos(aRightTip) * (radius - 0.014),
      Math.sin(aRightTip) * (radius - 0.014),
    );
    shape.quadraticCurveTo(
      Math.cos(aRightTip) * radius * 0.55,
      Math.sin(aRightTip) * radius * 0.55,
      Math.cos(aRightRoot) * rHub,
      Math.sin(aRightRoot) * rHub,
    );
  }
  shape.closePath();

  const bevel = 0.0045;
  const innerH = Math.max(0.012, hubHeight * 0.55 - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerH,
    steps: 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.rotateX(-Math.PI * 0.5);

  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    let y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    const rFrac = THREE.MathUtils.clamp((r - 0.04) / (radius - 0.04), 0, 1);
    // Graceful downward arch from central piston hub to outer caster sockets
    const drop = Math.pow(rFrac, 1.35) * (hubHeight * 0.58);
    y = y * (1 - rFrac * 0.25) - drop;
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeBoundingBox();
  if (geo.boundingBox) {
    geo.translate(0, -geo.boundingBox.min.y, 0);
  }
  return finalizePbrGeometry(geo, 3.0);
}

/**
 * Ergonomic S-curved lumbar chair backrest mesh panel seated at y=0 rising along +Y (supports occupant at +Z).
 * Uses a finely subdivided grid deformed in X/Z so S-curve lumbar & side wrap shade smoothly without cap triangulation creases.
 */
export function createErgonomicChairBackrestGeometry(
  width = 0.48,
  height = 0.56,
  thickness = 0.022,
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(width, height, thickness, 22, 26, 2);
  const pos = geo.getAttribute('position');
  const hw = width * 0.5;
  const ht = thickness * 0.5;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i) + height * 0.5; // shift to 0..height
    let z = pos.getZ(i);

    const ny = THREE.MathUtils.clamp(y / height, 0, 1);
    const nx = x / hw; // -1..1
    const nz = z / ht; // -1..1

    // Ergonomic torso silhouette width taper: broad lumbar -> pinched waist -> flared shoulders -> rounded top crest
    const waistDip = Math.exp(-Math.pow((ny - 0.36) / 0.18, 2)) * 0.14;
    const shoulderFlare = Math.exp(-Math.pow((ny - 0.72) / 0.22, 2)) * 0.08;
    const topRound = ny > 0.80 ? Math.pow((ny - 0.80) / 0.20, 2) * 0.38 : 0;
    const botRound = ny < 0.12 ? Math.pow((0.12 - ny) / 0.12, 2) * 0.24 : 0;
    const widthMult = Math.max(0.45, 0.90 - waistDip + shoulderFlare - topRound - botRound);

    // Subtle arched top crown & rounded corners
    const topCrown = (1 - nx * nx * 0.75) * 0.018 * THREE.MathUtils.smoothstep(ny, 0.75, 1.0);
    const perimeterTaper = Math.max(
      THREE.MathUtils.smoothstep(Math.abs(nx), 0.78, 1.0),
      THREE.MathUtils.smoothstep(Math.abs(ny * 2 - 1), 0.82, 1.0),
    );

    x *= widthMult;
    y += topCrown;
    z *= 1 - perimeterTaper * 0.45;

    // Smooth 3D S-curve lumbar support + upper shoulder recline + side bolster wrap
    const lumbar = Math.exp(-Math.pow((ny - 0.28) / 0.22, 2)) * 0.028;
    const upperLean = -Math.pow(Math.max(0, ny - 0.35), 1.4) * 0.044;
    const sideWrap = (nx * nx) * 0.032;
    z += lumbar + upperLean + sideWrap + nz * 0.001;

    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeBoundingBox();
  if (geo.boundingBox) {
    geo.translate(0, -geo.boundingBox.min.y, 0);
  }
  return finalizePbrGeometry(geo, 3.0);
}

/**
 * Contoured stadium-capsule office chair armrest pad centered at y=0 (length along Z, width along X).
 */
export function createCurvedChairArmrestGeometry(
  length = 0.245,
  width = 0.072,
  thickness = 0.024,
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const hl = length * 0.5;
  const r = Math.min(hw * 0.82, 0.024);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hl);
  shape.lineTo(hw - r, -hl);
  shape.quadraticCurveTo(hw, -hl, hw, -hl + r);
  shape.lineTo(hw, hl - r);
  shape.quadraticCurveTo(hw, hl, hw - r, hl);
  shape.lineTo(-hw + r, hl);
  shape.quadraticCurveTo(-hw, hl, -hw, hl - r);
  shape.lineTo(-hw, -hl + r);
  shape.quadraticCurveTo(-hw, -hl, -hw + r, -hl);
  shape.closePath();

  const bevel = Math.min(0.006, thickness * 0.3);
  const innerT = Math.max(0.006, thickness - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerT,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.9,
    bevelSegments: 3,
    curveSegments: 10,
  });
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(0, -innerT * 0.5, 0);
  return finalizePbrGeometry(geo, 3.0);
}

/**
 * Plush piped leatherette lounge sofa/seat cushion with tailored welt seam & subtle crown (centered on Y=0).
 */
export function createSofaCushionGeometry(
  width = 0.68,
  height = 0.14,
  depth = 0.66,
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(width, height, depth, 14, 6, 14);
  const pos = geo.getAttribute('position');
  const hw = width * 0.5;
  const hh = height * 0.5;
  const hd = depth * 0.5;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const nx = x / hw;
    const ny = y / hh;
    const nz = z / hd;

    const crown = (1 - nx * nx * 0.12) * (1 - nz * nz * 0.10);
    const cornerTuck = Math.max(0, Math.abs(nx) * Math.abs(nz) - 0.62) * 0.20;
    const edgeSeam = THREE.MathUtils.smoothstep(Math.max(Math.abs(nx), Math.abs(nz)), 0.84, 1.0) * 0.16;

    x *= 1 - cornerTuck * 0.12;
    z *= 1 - cornerTuck * 0.12;
    y = y * crown * (1 - edgeSeam * 0.25) + (ny > 0 ? (1 - nx * nx * 0.6) * (1 - nz * nz * 0.6) * 0.005 : 0);

    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  return finalizePbrGeometry(geo, 3.5);
}

/**
 * Contoured S-curved outer structural perimeter bezel wrapping cleanly around `createErgonomicChairBackrestGeometry`.
 */
export function createErgonomicBackFrameGeometry(
  width = 0.47,
  height = 0.54,
  tubeRadius = 0.015,
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const evalEdgePoint = (nxSign: number, ny: number): THREE.Vector3 => {
    const waistDip = Math.exp(-Math.pow((ny - 0.36) / 0.18, 2)) * 0.14;
    const shoulderFlare = Math.exp(-Math.pow((ny - 0.72) / 0.22, 2)) * 0.08;
    const topRound = ny > 0.80 ? Math.pow((ny - 0.80) / 0.20, 2) * 0.38 : 0;
    const botRound = ny < 0.12 ? Math.pow((0.12 - ny) / 0.12, 2) * 0.24 : 0;
    const widthMult = Math.max(0.45, 0.90 - waistDip + shoulderFlare - topRound - botRound);

    const x = nxSign * hw * widthMult;
    const topCrown = (1 - nxSign * nxSign * 0.75) * 0.018 * THREE.MathUtils.smoothstep(ny, 0.75, 1.0);
    const y = ny * height + topCrown;
    const lumbar = Math.exp(-Math.pow((ny - 0.28) / 0.22, 2)) * 0.028;
    const upperLean = -Math.pow(Math.max(0, ny - 0.35), 1.4) * 0.044;
    const sideWrap = nxSign * nxSign * 0.032;
    const z = lumbar + upperLean + sideWrap - 0.004;
    return new THREE.Vector3(x, y, z);
  };

  const loopPts: THREE.Vector3[] = [];
  // Bottom center -> right side bottom-to-top -> top crest right-to-left -> left side top-to-bottom
  const sideSamples = 14;
  for (let i = 0; i < 4; i++) {
    const nx = -0.35 + (i / 3) * 0.70;
    const y = 0.008;
    const lumbar = Math.exp(-Math.pow((0.02 - 0.28) / 0.22, 2)) * 0.028;
    loopPts.push(new THREE.Vector3(nx * hw * 0.62, y, lumbar + nx * nx * 0.012 - 0.004));
  }
  for (let i = 0; i <= sideSamples; i++) {
    loopPts.push(evalEdgePoint(1, 0.04 + (i / sideSamples) * 0.92));
  }
  for (let i = 1; i < 6; i++) {
    const nx = 0.55 - (i / 6) * 1.1;
    const topCrown = (1 - nx * nx * 0.75) * 0.018;
    const upperLean = -Math.pow(1 - 0.35, 1.4) * 0.044;
    loopPts.push(new THREE.Vector3(nx * hw * 0.52, height + topCrown, upperLean + nx * nx * 0.016 - 0.004));
  }
  for (let i = sideSamples; i >= 0; i--) {
    loopPts.push(evalEdgePoint(-1, 0.04 + (i / sideSamples) * 0.92));
  }

  const curve = new THREE.CatmullRomCurve3(loopPts, true, 'centripetal');
  const geo = new THREE.TubeGeometry(curve, 68, tubeRadius, 12, true);
  // Subtle architectural profile flatten along Z
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    pos.setZ(i, z * 0.92);
  }
  pos.needsUpdate = true;
  return finalizePbrGeometry(geo, 3.0);
}

/**
 * Ergonomic molded waterfall chair seat cushion (curved thigh drop along +Z, subtly dished seat pocket, centered Y=0).
 */
export function createWaterfallSeatCushionGeometry(
  width = 0.49,
  height = 0.068,
  depth = 0.46,
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(width, height, depth, 14, 6, 16);
  const pos = geo.getAttribute('position');
  const hw = width * 0.5;
  const hh = height * 0.5;
  const hd = depth * 0.5;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const nx = x / hw;
    const ny = y / hh;
    const nz = z / hd;

    const cornerRound = Math.max(0, Math.abs(nx) * Math.abs(nz) - 0.58) * 0.24;
    x *= 1 - cornerRound * 0.14;
    z *= 1 - cornerRound * 0.14;

    // Front thigh waterfall roll along +Z
    const waterfallDrop = nz > 0.55 ? Math.pow((nz - 0.55) / 0.45, 2) * 0.022 : 0;
    // Gentle ergonomic pelvic dish in center-rear + raised lateral thigh bolsters
    const seatDish = ny > 0 ? -(1 - nx * nx * 1.1) * Math.exp(-Math.pow((nz + 0.1) / 0.55, 2)) * 0.007 : 0;
    const edgeBevel = THREE.MathUtils.smoothstep(Math.max(Math.abs(nx), Math.abs(nz)), 0.80, 1.0) * 0.35;

    y = y * (1 - edgeBevel * 0.42) - waterfallDrop + seatDish;
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  return finalizePbrGeometry(geo, 3.5);
}

/**
 * Tailored upright sofa backrest cushion with flat rear wall (-Z), tapered top crown, piped edges & gentle lumbar belly (+Z).
 */
export function createTailoredBackCushionGeometry(
  width = 0.44,
  height = 0.37,
  depth = 0.125,
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(width, height, depth, 14, 14, 6);
  const pos = geo.getAttribute('position');
  const hw = width * 0.5;
  const hh = height * 0.5;
  const hd = depth * 0.5;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const nx = x / hw;
    const ny = y / hh; // -1 bottom .. +1 top
    const nz = z / hd; // -1 rear .. +1 front

    const edgeRound = THREE.MathUtils.smoothstep(Math.max(Math.abs(nx), Math.abs(ny)), 0.80, 1.0);
    // Keep rear (-Z) relatively flat against frame, sculpt plush tailored crown on front (+Z)
    if (nz > 0) {
      const topTaper = ny > 0.15 ? (ny - 0.15) * 0.22 : 0;
      const centerBelly = (1 - nx * nx * 0.45) * (1 - ny * ny * 0.55) * 0.016;
      const stitchChannel = Math.exp(-Math.pow((ny + 0.08) / 0.12, 2)) * (1 - nx * nx * 0.5) * 0.006;
      z = z * (1 - topTaper - edgeRound * 0.38) + centerBelly - stitchChannel;
    } else {
      z = z * (1 - edgeRound * 0.25);
    }
    x *= 1 - (ny > 0.65 ? (ny - 0.65) * 0.08 : 0);
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  return finalizePbrGeometry(geo, 3.5);
}

/**
 * Lathed glass craft beverage bottle seated at y=0 (round belly, tapered shoulder, neck & flared lip).
 */
export function createBeverageBottleGeometry(
  radius = 0.030,
  height = 0.195,
): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(radius * 0.88, 0.0),
    new THREE.Vector2(radius, 0.008),
    new THREE.Vector2(radius, height * 0.46),
    new THREE.Vector2(radius * 0.84, height * 0.56),
    new THREE.Vector2(radius * 0.42, height * 0.72),
    new THREE.Vector2(radius * 0.36, height * 0.94),
    new THREE.Vector2(radius * 0.44, height * 0.96),
    new THREE.Vector2(radius * 0.38, height),
    new THREE.Vector2(0.0, height),
  ];
  const geo = new THREE.LatheGeometry(pts, 20);
  return finalizePbrGeometry(geo, 4.0);
}

/**
 * Lathed aluminum 12oz beverage can seated at y=0 (tapered bottom foot, cylinder wall, tapered neck chime & recessed lid).
 */
export function createBeverageCanGeometry(
  radius = 0.032,
  height = 0.118,
): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(radius * 0.78, 0.0),
    new THREE.Vector2(radius, 0.009),
    new THREE.Vector2(radius, height * 0.84),
    new THREE.Vector2(radius * 0.84, height * 0.96),
    new THREE.Vector2(radius * 0.86, height),
    new THREE.Vector2(radius * 0.76, height - 0.003),
    new THREE.Vector2(0.0, height - 0.003),
  ];
  const geo = new THREE.LatheGeometry(pts, 22);
  return finalizePbrGeometry(geo, 4.0);
}

/**
 * Sculpted ergonomic wireless office mouse seated at y=0 (buttons toward -Z, palm arch toward +Z).
 */
export function createErgonomicMouseGeometry(
  width = 0.062,
  height = 0.035,
  depth = 0.108,
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(width, height, depth, 10, 6, 14);
  const pos = geo.getAttribute('position');
  const hw = width * 0.5;
  const hh = height * 0.5;
  const hd = depth * 0.5;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i) + hh; // 0..height
    let z = pos.getZ(i);

    const nx = x / hw;
    const ny = THREE.MathUtils.clamp(y / height, 0, 1);
    const nz = z / hd; // -1 front buttons .. +1 rear heel

    // Taper plan shape toward front nose & rounded rear heel
    const planTaper = 1 - Math.pow(nz, 2) * 0.24 - (nz < 0 ? 0.06 : 0);
    x *= planTaper;

    // Sidewall inward sweep near bottom skirt
    if (ny < 0.35) {
      x *= 0.88 + ny * 0.34;
    }
    // Arch height profile: low sloped front click buttons (-Z), peaked palm hump at nz=+0.22, rounded rear
    if (ny > 0.25) {
      const arch = Math.exp(-Math.pow((nz - 0.18) / 0.78, 2));
      const sideRoll = 1 - nx * nx * 0.42;
      const frontDrop = nz < -0.15 ? Math.pow((-0.15 - nz) / 0.85, 1.35) * 0.42 : 0;
      y = height * Math.max(0.28, ny * (0.58 + arch * 0.42) * sideRoll * (1 - frontDrop));
    }

    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeBoundingBox();
  if (geo.boundingBox) {
    geo.translate(0, -geo.boundingBox.min.y, 0);
  }
  return finalizePbrGeometry(geo, 4.0);
}

/**
 * Trapezoidal beveled 24K gold bullion ingot bar seated cleanly at y=0.
 */
export function createGoldBullionBarGeometry(
  width = 0.082,
  height = 0.036,
  depth = 0.165,
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(width, height, depth, 4, 3, 4);
  const pos = geo.getAttribute('position');
  const hh = height * 0.5;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i) + hh;
    let z = pos.getZ(i);
    const t = THREE.MathUtils.clamp(y / height, 0, 1);
    const scaleX = 1 - t * 0.24;
    const scaleZ = 1 - t * 0.16;
    x *= scaleX;
    z *= scaleZ;
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  return finalizePbrGeometry(geo, 4.0);
}

/**
 * Chamfered trapezoidal bar segment used in 4-way rotational symmetry for modern bank octagon emblem.
 */
export function createChaseOctagonBarGeometry(
  outerSpan = 0.16,
  barHeight = 0.052,
  thickness = 0.022,
): THREE.BufferGeometry {
  const hw = outerSpan * 0.5;
  const innerHw = hw - barHeight * 0.72;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(innerHw, barHeight);
  shape.lineTo(-innerHw, barHeight);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: Math.min(0.004, thickness * 0.2),
    bevelThickness: Math.min(0.004, thickness * 0.2),
  });
  geo.translate(0, 0, -thickness * 0.5);
  return finalizePbrGeometry(geo, 4.0);
}

/**
 * Arched half-cylinder banker's lamp hood extruded along X with flared lower skirt lips and hollow interior.
 * Bottom skirt rests cleanly at y = 0.
 */
export function createCurvedBankerLampShadeGeometry(
  width = 0.22,
  height = 0.068,
  depth = 0.11,
  wallThickness = 0.005,
): THREE.BufferGeometry {
  const hd = depth * 0.5;
  const wall = Math.min(wallThickness, Math.min(height, depth) * 0.18);
  const shape = new THREE.Shape();

  // Cross-section in UV space (mapped to Z/Y after rotateY(PI/2))
  shape.moveTo(-hd, 0);
  shape.lineTo(-hd * 0.9, height * 0.14);
  shape.quadraticCurveTo(-hd * 0.82, height * 0.96, 0, height);
  shape.quadraticCurveTo(hd * 0.82, height * 0.96, hd * 0.9, height * 0.14);
  shape.lineTo(hd, 0);
  shape.lineTo(hd - wall, 0);
  shape.lineTo(hd * 0.9 - wall, height * 0.14);
  shape.quadraticCurveTo(hd * 0.78 - wall, height * 0.92 - wall, 0, height - wall);
  shape.quadraticCurveTo(-hd * 0.78 + wall, height * 0.92 - wall, -hd * 0.9 + wall, height * 0.14);
  shape.lineTo(-hd + wall, 0);
  shape.closePath();

  const extrudeWidth = Math.max(0.02, width - 0.004);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeWidth,
    bevelEnabled: true,
    bevelSegments: 2,
    curveSegments: 16,
    steps: 1,
    bevelSize: 0.002,
    bevelThickness: 0.002,
  });
  geo.translate(0, 0, -extrudeWidth * 0.5);
  geo.rotateY(Math.PI / 2);
  geo.computeBoundingBox();
  if (geo.boundingBox) {
    geo.translate(0, -geo.boundingBox.min.y, 0);
  }
  return finalizePbrGeometry(geo, 4.0);
}

/**
 * Plump zippered leather/canvas bank deposit pouch with stitched perimeter gusset pinch and organic folds.
 * Grounded flat at y = 0.
 */
export function createZippedDepositPouchGeometry(
  width = 0.22,
  height = 0.056,
  depth = 0.17,
  seed = 1,
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(width, height, depth, 14, 6, 12);
  const pos = geo.getAttribute('position');
  const hw = Math.max(0.001, width * 0.5);
  const hd = Math.max(0.001, depth * 0.5);
  const hh = height * 0.5;
  const seamY = height * 0.42;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i) + hh;
    let z = pos.getZ(i);

    const nx = THREE.MathUtils.clamp(x / hw, -1, 1);
    const nz = THREE.MathUtils.clamp(z / hd, -1, 1);
    const ny = THREE.MathUtils.clamp(y / height, 0, 1);

    // Rounded corner plan contour
    const cornerDist = Math.max(Math.abs(nx), Math.abs(nz));
    const roundPull = cornerDist > 0.72 ? 1 - Math.pow((cornerDist - 0.72) / 0.28, 2) * 0.065 : 1;
    x *= roundPull;
    z *= roundPull;

    // Stitched perimeter gusset pinch around the outer flange
    const edgeFactor = THREE.MathUtils.clamp((Math.max(Math.abs(nx), Math.abs(nz)) - 0.62) / 0.38, 0, 1);
    const pinch = Math.pow(edgeFactor, 1.55) * 0.76;
    y = y + (seamY - y) * pinch;

    // Stuffed center belly crown + subtle diagonal fabric creases
    const bell = Math.max(0, 1 - (nx * nx * 0.76 + nz * nz * 0.76));
    const crease =
      Math.sin(nx * 5.2 + nz * 3.8 + seed * 1.73) *
      Math.cos(nz * 4.4 - seed * 0.91) *
      height *
      0.055 *
      bell;
    if (ny > 0.55) {
      y += bell * height * 0.16 + crease;
    } else if (ny < 0.22) {
      // Slightly flattened underside so pouch rests securely on vault shelves/tables
      y = y * 0.72;
    }

    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeBoundingBox();
  if (geo.boundingBox) {
    geo.translate(0, -geo.boundingBox.min.y, 0);
  }
  return finalizePbrGeometry(geo, 4.0);
}

/**
 * Heavy slumped canvas bank coin sack with pleated belly, tightly cinched drawstring collar, and flared cuff.
 * Seated dead flat at y = 0.
 */
export function createCinchedCoinSackGeometry(
  width = 0.19,
  height = 0.14,
  depth = 0.22,
  seed = 1,
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(0.5, 0.5, height, 24, 14, false);
  const pos = geo.getAttribute('position');
  const hw = width * 0.5;
  const hd = depth * 0.5;
  const hh = height * 0.5;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i) + hh;
    let z = pos.getZ(i);

    const t = THREE.MathUtils.clamp(y / height, 0, 1);
    const theta = Math.atan2(z, x);
    const r = Math.hypot(x, z) * 2; // 0..1 normalized radius from axis

    let profile = 1;
    if (t < 0.14) {
      const k = t / 0.14;
      profile = 0.68 + Math.sin(k * Math.PI * 0.5) * 0.32;
    } else if (t < 0.52) {
      const k = (t - 0.14) / 0.38;
      profile = 1.0 + Math.sin(k * Math.PI) * 0.09;
    } else if (t < 0.73) {
      const k = (t - 0.52) / 0.21;
      profile = 1.0 - Math.pow(k, 1.35) * 0.72; // cinches down to 0.28 at drawstring waist
    } else {
      const k = (t - 0.73) / 0.27;
      profile = 0.28 + Math.pow(k, 0.85) * 0.22; // ruffled open canvas cuff
    }

    // Fabric gather pleats radiating through cinched collar and cuff
    const collarGaussian = Math.exp(-Math.pow((t - 0.73) / 0.14, 2));
    const cuffGain = THREE.MathUtils.clamp((t - 0.72) / 0.28, 0, 1);
    const pleatAmp = 0.032 + 0.15 * collarGaussian + 0.08 * cuffGain;
    const pleat =
      1 +
      Math.sin(theta * 9 + seed * 1.9) * pleatAmp +
      Math.cos(theta * 5 - seed * 2.3) * (pleatAmp * 0.45);

    const scale = profile * pleat;
    const baseTheta = r > 0.001 ? theta : 0;
    const radScale = r * scale;
    x = Math.cos(baseTheta) * radScale * hw + Math.sin(t * Math.PI) * 0.006 * Math.sin(seed * 2.1);
    z = Math.sin(baseTheta) * radScale * hd + Math.sin(t * Math.PI) * 0.005 * Math.cos(seed * 1.7);

    if (t < 0.04) {
      y = 0;
    }

    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeBoundingBox();
  if (geo.boundingBox) {
    geo.translate(0, -geo.boundingBox.min.y, 0);
  }
  return finalizePbrGeometry(geo, 4.0);
}

/**
 * Ergonomic low-profile desk keyboard with angled riser wedge (elevated rear at -Z, low front at +Z),
 * perimeter chamfered bezel, and stepped tactile keycap row clusters. Grounded at y = 0.
 */
export function createSculptedKeyboardGeometry(
  width = 0.32,
  height = 0.018,
  depth = 0.11,
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(width, height, depth, 34, 4, 16);
  const pos = geo.getAttribute('position');
  const hw = Math.max(0.001, width * 0.5);
  const hd = Math.max(0.001, depth * 0.5);
  const hh = height * 0.5;
  const hasNumpad = width >= 0.29;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i) + hh;
    let z = pos.getZ(i);

    const nx = THREE.MathUtils.clamp(x / hw, -1, 1);
    const nz = THREE.MathUtils.clamp(z / hd, -1, 1);
    const ny = THREE.MathUtils.clamp(y / height, 0, 1);

    const cornerT = Math.max(0, Math.max(Math.abs(nx), Math.abs(nz)) - 0.88) / 0.12;
    x *= 1 - cornerT * 0.018;
    z *= 1 - cornerT * 0.024;

    const wedgeScale = 0.74 - nz * 0.26;
    if (ny > 0.18) {
      y *= wedgeScale;

      const inBezelX = Math.abs(nx) < 0.92;
      const inBezelZ = Math.abs(nz) < 0.84;
      if (ny > 0.78 && inBezelX && inBezelZ) {
        const gapA = hasNumpad && nx > 0.42 && nx < 0.48;
        const gapB = hasNumpad && nx > 0.65 && nx < 0.70;
        if (gapA || gapB) {
          y -= height * 0.10;
        } else {
          const rowPhase = ((nz + 0.82) / 1.64) * 5.0;
          const rowFrac = rowPhase - Math.floor(rowPhase);
          const keyCrown = Math.sin(rowFrac * Math.PI);
          const colMod = nx > -0.34 && nx < 0.20 && rowPhase > 4.0
            ? 0.95
            : 0.72 + 0.28 * Math.abs(Math.sin(nx * (hasNumpad ? 28 : 22)));
          y += height * 0.18 * keyCrown * colMod;
        }
      }
    } else {
      y = 0;
    }

    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeBoundingBox();
  if (geo.boundingBox) {
    geo.translate(0, -geo.boundingBox.min.y, 0);
  }
  return finalizePbrGeometry(geo, 4.0);
}

/**
 * Sleek thermal POS receipt printer housing with sloped top cover, front paper-exit notch,
 * and curved front chin bezel. Grounded at y = 0.
 */
export function createSculptedPrinterBodyGeometry(
  width = 0.125,
  height = 0.095,
  depth = 0.14,
): THREE.BufferGeometry {
  const hd = depth * 0.5;
  const shape = new THREE.Shape();

  shape.moveTo(-hd, 0);
  shape.lineTo(hd, 0);
  shape.lineTo(hd, height * 0.42);
  shape.quadraticCurveTo(hd * 0.96, height * 0.58, hd * 0.72, height * 0.64);
  shape.lineTo(hd * 0.52, height * 0.64);
  shape.lineTo(hd * 0.52, height * 0.74);
  shape.quadraticCurveTo(hd * 0.36, height * 0.92, -hd * 0.15, height * 0.96);
  shape.lineTo(-hd * 0.88, height * 0.92);
  shape.quadraticCurveTo(-hd, height * 0.90, -hd, height * 0.72);
  shape.closePath();

  const extrudeW = Math.max(0.03, width - 0.008);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeW,
    bevelEnabled: true,
    bevelSegments: 2,
    curveSegments: 10,
    steps: 1,
    bevelSize: 0.004,
    bevelThickness: 0.004,
  });
  geo.translate(0, 0, -extrudeW * 0.5);
  geo.rotateY(-Math.PI / 2);
  geo.computeBoundingBox();
  if (geo.boundingBox) {
    geo.translate(0, -geo.boundingBox.min.y, 0);
  }
  return finalizePbrGeometry(geo, 4.0);
}

/**
 * Hollow half-cylindrical architectural picture-light sconce shade extruded along X.
 * Bottom aperture lips rest at y = 0.
 */
export function createArchSconceHoodGeometry(
  width = 0.20,
  height = 0.036,
  depth = 0.056,
): THREE.BufferGeometry {
  const hd = depth * 0.5;
  const wall = Math.min(0.005, Math.min(height, depth) * 0.2);
  const shape = new THREE.Shape();

  shape.moveTo(-hd, 0);
  shape.quadraticCurveTo(-hd * 0.85, height * 0.96, 0, height);
  shape.quadraticCurveTo(hd * 0.85, height * 0.96, hd, 0);
  shape.lineTo(hd - wall, 0);
  shape.quadraticCurveTo(hd * 0.78 - wall, height * 0.90 - wall, 0, height - wall);
  shape.quadraticCurveTo(-hd * 0.78 + wall, height * 0.90 - wall, -hd + wall, 0);
  shape.closePath();

  const extrudeW = Math.max(0.04, width - 0.004);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeW,
    bevelEnabled: true,
    bevelSegments: 2,
    curveSegments: 12,
    steps: 1,
    bevelSize: 0.002,
    bevelThickness: 0.002,
  });
  geo.translate(0, 0, -extrudeW * 0.5);
  geo.rotateY(Math.PI / 2);
  geo.computeBoundingBox();
  if (geo.boundingBox) {
    geo.translate(0, -geo.boundingBox.min.y, 0);
  }
  return finalizePbrGeometry(geo, 4.0);
}

/**
 * Smooth shouldered cylindrical HDPE pharmacy stock bottle grounded at y = 0,
 * with chamfered foot, straight label wall, tapered shoulder, and threaded neck.
 */
export function createShoulderedBottleGeometry(
  radius = 0.028,
  height = 0.12,
  lipBevel = 0.002,
  segments = 16,
): THREE.BufferGeometry {
  const b = Math.min(lipBevel, radius * 0.18, height * 0.06);
  const shoulderStart = height * 0.72;
  const neckStart = height * 0.87;
  const neckTop = height * 0.99;
  const neckR = radius * 0.56;

  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radius - b, 0),
    new THREE.Vector2(radius, b),
    new THREE.Vector2(radius, shoulderStart),
    new THREE.Vector2(radius * 0.90, shoulderStart + (neckStart - shoulderStart) * 0.35),
    new THREE.Vector2(neckR * 1.12, shoulderStart + (neckStart - shoulderStart) * 0.76),
    new THREE.Vector2(neckR, neckStart),
    new THREE.Vector2(neckR, neckTop - b * 0.6),
    new THREE.Vector2(neckR * 1.06, neckTop - b * 0.25),
    new THREE.Vector2(neckR - b * 0.5, neckTop),
    new THREE.Vector2(0, neckTop),
  ];
  const geo = new THREE.LatheGeometry(pts, segments);
  return finalizePbrGeometry(geo, 6.0);
}

/**
 * Stamped U-channel steel swivel caster fork yoke (open underside straddling a wheel centered at y = 0).
 * Rising up to `forkHeight` above the axle center with rounded bottom axle ears.
 */
export function createSwivelCasterForkGeometry(
  wheelWidth = 0.036,
  forkHeight = 0.068,
  wheelRadius = 0.056,
  forkDepth?: number,
): THREE.BufferGeometry {
  const innerHalfW = wheelWidth * 0.5 + 0.003;
  const plateT = Math.max(0.003, Math.min(0.0055, wheelRadius * 0.10));
  const outerHalfW = innerHalfW + plateT;
  const earBottom = -Math.min(0.012, wheelRadius * 0.24);
  const archTop = Math.min(forkHeight - plateT * 1.05, wheelRadius + 0.005);
  const depth = forkDepth ?? Math.max(0.026, Math.min(0.062, wheelRadius * 0.92));

  const shape = new THREE.Shape();
  shape.moveTo(-outerHalfW, earBottom * 0.4);
  shape.quadraticCurveTo(-outerHalfW, earBottom, -innerHalfW - plateT * 0.5, earBottom);
  shape.quadraticCurveTo(-innerHalfW, earBottom, -innerHalfW, earBottom * 0.4);
  shape.lineTo(-innerHalfW, Math.max(0.006, archTop - 0.008));
  shape.quadraticCurveTo(-innerHalfW, archTop, 0, archTop);
  shape.quadraticCurveTo(innerHalfW, archTop, innerHalfW, Math.max(0.006, archTop - 0.008));
  shape.lineTo(innerHalfW, earBottom * 0.4);
  shape.quadraticCurveTo(innerHalfW, earBottom, innerHalfW + plateT * 0.5, earBottom);
  shape.quadraticCurveTo(outerHalfW, earBottom, outerHalfW, earBottom * 0.4);
  shape.lineTo(outerHalfW, forkHeight - 0.003);
  shape.quadraticCurveTo(outerHalfW, forkHeight, outerHalfW - 0.004, forkHeight);
  shape.lineTo(-outerHalfW + 0.004, forkHeight);
  shape.quadraticCurveTo(-outerHalfW, forkHeight, -outerHalfW, forkHeight - 0.003);
  shape.closePath();

  const bevel = Math.min(plateT * 0.24, 0.0014);
  const innerD = Math.max(0.010, depth - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerD,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -innerD * 0.5);
  return finalizePbrGeometry(geo, 3.0);
}

/**
 * Ergonomic curved telephone handset arch spanning along Z between acoustic ear & mouth cups.
 */
export function createPhoneHandsetArchGeometry(
  span = 0.118,
  archHeight = 0.022,
  tubeRadius = 0.011,
): THREE.BufferGeometry {
  const half = span * 0.5;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.006, -half),
    new THREE.Vector3(0, archHeight * 0.85, -half * 0.55),
    new THREE.Vector3(0, archHeight, 0),
    new THREE.Vector3(0, archHeight * 0.85, half * 0.55),
    new THREE.Vector3(0, 0.006, half),
  ]);
  const geo = new THREE.TubeGeometry(curve, 18, tubeRadius, 12, false);
  geo.scale(1.18, 0.78, 1.0);
  return finalizePbrGeometry(geo, 3.0);
}

/**
 * Machined tapered lever arm with rounded pivot boss at x = 0 extending along +X.
 */
export function createTaperedLeverHandleGeometry(
  length = 0.078,
  rootWidth = 0.017,
  tipWidth = 0.011,
  thickness = 0.012,
): THREE.BufferGeometry {
  const r0 = rootWidth * 0.5;
  const r1 = tipWidth * 0.5;
  const armLen = Math.max(length - r1, r0 + 0.01);

  const shape = new THREE.Shape();
  shape.absarc(0, 0, r0, Math.PI * 0.5, Math.PI * 1.5, false);
  shape.lineTo(armLen, -r1);
  shape.absarc(armLen, 0, r1, -Math.PI * 0.5, Math.PI * 0.5, false);
  shape.closePath();

  const bevel = Math.min(thickness * 0.22, 0.0022);
  const innerT = Math.max(0.002, thickness - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerT,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.translate(0, 0, -innerT * 0.5);
  return finalizePbrGeometry(geo, 3.0);
}

/**
 * Contoured ergonomic pistol grip with finger contour and flared pommel base, centered at origin.
 */
export function createPistolGripGeometry(
  height = 0.095,
  depth = 0.034,
  width = 0.028,
): THREE.BufferGeometry {
  const hh = height * 0.5;
  const hd = depth * 0.5;
  // Side profile in XY (X = Z depth after rotating Y by PI/2)
  const shape = new THREE.Shape();
  shape.moveTo(-hd * 0.82, hh);
  shape.quadraticCurveTo(-hd * 0.96, hh * 0.2, -hd * 0.88, -hh * 0.65);
  shape.quadraticCurveTo(-hd * 1.06, -hh * 0.94, -hd * 0.92, -hh);
  shape.lineTo(hd * 0.94, -hh);
  shape.quadraticCurveTo(hd * 1.04, -hh * 0.84, hd * 0.72, -hh * 0.62);
  shape.quadraticCurveTo(hd * 0.62, -hh * 0.22, hd * 0.74, 0.0);
  shape.quadraticCurveTo(hd * 0.58, hh * 0.35, hd * 0.78, hh * 0.65);
  shape.quadraticCurveTo(hd * 0.88, hh * 0.9, hd * 0.78, hh);
  shape.closePath();

  const bevel = Math.min(width * 0.24, 0.0055);
  const innerW = Math.max(0.006, width - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerW,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.translate(0, 0, -innerW * 0.5);
  geo.rotateY(Math.PI * 0.5);
  return finalizePbrGeometry(geo, 3.0);
}






