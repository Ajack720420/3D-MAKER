import * as THREE from 'three';
import { DoorId, DoorSpec } from './carDimensions';
import {
  WRANGLER_DOOR_SPECS,
  WRANGLER_SPECS,
  WRANGLER_WHEEL_SPECS,
  evalWranglerHoodY,
  evalWranglerTubHalfWidth,
  evalWranglerWindshieldPoint,
} from './wranglerDimensions';
import { CarMaterials } from './materials';
import { buildLoftedPatch, buildTrimTube } from './surfaceLoft';
import { buildAllWheels, buildSingleWheel } from './buildWheels';
import { BuiltVehicleAssembly, VEHICLE_CATALOG } from './vehicleTypes';

const WRANGLER_HOOD_HINGE: [number, number, number] = [0, WRANGLER_SPECS.hoodTopY, WRANGLER_SPECS.zCowl];

/** Creates a 2D rounded rectangle Shape centered at (0, 0) for crisp automotive beveled extrusions */
function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const cr = Math.min(r, hw * 0.95, hh * 0.95);
  const s = new THREE.Shape();
  s.moveTo(-hw + cr, -hh);
  s.lineTo(hw - cr, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  s.lineTo(hw, hh - cr);
  s.quadraticCurveTo(hw, hh, hw - cr, hh);
  s.lineTo(-hw + cr, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  s.lineTo(-hw, -hh + cr);
  s.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  return s;
}

/** Creates a 2D rounded rectangle Path hole centered at (0, 0) */
function createRoundedRectPath(w: number, h: number, r: number): THREE.Path {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const cr = Math.min(r, hw * 0.95, hh * 0.95);
  const p = new THREE.Path();
  p.moveTo(-hw + cr, -hh);
  p.lineTo(hw - cr, -hh);
  p.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  p.lineTo(hw, hh - cr);
  p.quadraticCurveTo(hw, hh, hw - cr, hh);
  p.lineTo(-hw + cr, hh);
  p.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  p.lineTo(-hw, -hh + cr);
  p.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  return p;
}

/** Creates a centered smoothly beveled automotive panel/part geometry (no harsh 90° Minecraft edges!) */
function buildBeveledBoxGeo(
  w: number,
  h: number,
  d: number,
  cornerR: number,
  bevel = 0.008,
): THREE.ExtrudeGeometry {
  const b = Math.min(bevel, d * 0.35, w * 0.25, h * 0.25);
  const shape = createRoundedRectShape(Math.max(0.004, w - b * 2), Math.max(0.004, h - b * 2), cornerR);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.002, d - b * 2),
    bevelEnabled: b > 0.0005,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 3,
    curveSegments: 10,
  });
  geo.center();
  return geo;
}

/** Creates a centered beveled hollow automotive frame (grille slot bezels, JL window frames, tail rings!) */
function buildBeveledFrameGeo(
  outerW: number,
  outerH: number,
  innerW: number,
  innerH: number,
  outerR: number,
  innerR: number,
  depth: number,
  bevel = 0.005,
): THREE.ExtrudeGeometry {
  const b = Math.min(bevel, depth * 0.35);
  const shape = createRoundedRectShape(outerW - b * 2, outerH - b * 2, outerR);
  shape.holes.push(createRoundedRectPath(innerW + b * 2, innerH + b * 2, innerR));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.002, depth - b * 2),
    bevelEnabled: b > 0.0005,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.center();
  return geo;
}

/**
 * Creates a centered smoothly beveled custom-contour 2D Shape extrusion (ideal for faceted stealth
 * Rubicon steel bumpers, stepped spare-tire bumper cutouts, and pinched JL hourglass taillights!).
 */
function buildBeveledShapeGeo(shape: THREE.Shape, depth: number, bevel = 0.010): THREE.ExtrudeGeometry {
  const b = Math.min(bevel, depth * 0.36);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.002, depth - b * 2),
    bevelEnabled: b > 0.0005,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 3,
    curveSegments: 14,
  });
  geo.center();
  return geo;
}

/** Creates an authentic JL Wrangler pinched-waist hourglass / C-clamp LED taillight shape */
function createHourglassFrameGeo(
  outerW: number,
  outerH: number,
  pinchIn: number,
  thickness: number,
  depth: number,
): THREE.ExtrudeGeometry {
  const makeLoop = (hw: number, hh: number, pinch: number, isHole: boolean) => {
    const r = Math.min(0.024, hw * 0.45);
    const p = isHole ? new THREE.Path() : new THREE.Shape();
    // Bottom-left -> bottom-right -> pinched right waist -> top-right -> top-left -> pinched left waist
    p.moveTo(-hw + r, -hh);
    p.lineTo(hw - r, -hh);
    p.quadraticCurveTo(hw, -hh, hw, -hh + r);
    p.bezierCurveTo(hw, -hh * 0.32, hw - pinch, -hh * 0.24, hw - pinch, 0);
    p.bezierCurveTo(hw - pinch, hh * 0.24, hw, hh * 0.32, hw, hh - r);
    p.quadraticCurveTo(hw, hh, hw - r, hh);
    p.lineTo(-hw + r, hh);
    p.quadraticCurveTo(-hw, hh, -hw, hh - r);
    p.bezierCurveTo(-hw, hh * 0.32, -hw + pinch, hh * 0.24, -hw + pinch, 0);
    p.bezierCurveTo(-hw + pinch, -hh * 0.24, -hw, -hh * 0.32, -hw, -hh + r);
    p.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
    return p;
  };
  const outer = makeLoop(outerW * 0.5, outerH * 0.5, pinchIn, false) as THREE.Shape;
  outer.holes.push(makeLoop(outerW * 0.5 - thickness, outerH * 0.5 - thickness, Math.max(0.004, pinchIn * 0.72), true) as THREE.Path);
  return buildBeveledShapeGeo(outer, depth, 0.003);
}

/**
 * Shared JL Wrangler automotive body-side cross-section offset (applied consistently across
 * front cowl, front door, rear door, and rear quarter so the iconic JL upper waist crease flows unbroken!).
 */
function evalWranglerBodySideOffset(v: number): number {
  const topRoll = -0.015 * Math.pow(Math.max(0, (v - 0.87) / 0.13), 2.0);
  // Signature JL Wrangler crisp recessed horizontal character crease near upper beltline
  const waistTrough = -0.011 * Math.exp(-Math.pow((v - 0.81) / 0.032, 2));
  const waistShoulder = 0.007 * Math.exp(-Math.pow((v - 0.875) / 0.036, 2));
  // Subtle athletic mid-body crown & clean lower rocker tuck
  const bodyCrown = 0.010 * Math.sin(v * Math.PI);
  const lowerTuck = -0.022 * Math.pow(Math.max(0, (0.16 - v) / 0.16), 1.8);
  return topRoll + waistTrough + waistShoulder + bodyCrown + lowerTuck;
}

/**
 * Builds one smoothly contoured, continuously rounded high-clearance JL Rubicon trapezoidal fender flare!
 * Uses a single unbroken 20-segment rounded cross-section loft (ZERO sharp 90° flat-slab corners),
 * with the rear flare tail gracefully curving and tapering flush into the sculpted rear bumper corner!
 */
function buildWranglerHighClearanceFlare(
  side: 1 | -1,
  isFront: boolean,
  mats: CarMaterials,
): THREE.Group {
  const group = new THREE.Group();
  group.name = `Wrangler_${isFront ? 'Front' : 'Rear'}_FenderFlare_${side === 1 ? 'L' : 'R'}`;

  const xOuterBase = WRANGLER_SPECS.flareOuterHalfW;

  // Smooth multi-knot JL Rubicon high-clearance trapezoid arch profile (decreasing Z)
  // Rear flare tapers cleanly inward at the rear tail to terminate flush atop the wraparound rear bumper!
  const pts: Array<{ z: number; y: number; xIn: number; xOut: number; thick: number }> = isFront
    ? [
        { z: 2.09, y: 0.902, xIn: evalWranglerTubHalfWidth(2.09) - 0.016, xOut: xOuterBase - 0.022, thick: 0.068 },
        { z: 2.03, y: 0.946, xIn: evalWranglerTubHalfWidth(2.03) - 0.016, xOut: xOuterBase - 0.004, thick: 0.072 },
        { z: 1.94, y: 0.986, xIn: evalWranglerTubHalfWidth(1.94) - 0.016, xOut: xOuterBase, thick: 0.074 },
        { z: 1.78, y: 1.006, xIn: evalWranglerTubHalfWidth(1.78) - 0.016, xOut: xOuterBase, thick: 0.074 },
        { z: 1.32, y: 1.006, xIn: evalWranglerTubHalfWidth(1.32) - 0.016, xOut: xOuterBase, thick: 0.074 },
        { z: 1.15, y: 0.972, xIn: evalWranglerTubHalfWidth(1.15) - 0.016, xOut: xOuterBase - 0.004, thick: 0.070 },
        { z: 1.04, y: 0.855, xIn: evalWranglerTubHalfWidth(1.04) - 0.016, xOut: xOuterBase - 0.016, thick: 0.064 },
        { z: 0.97, y: 0.625, xIn: evalWranglerTubHalfWidth(0.97) - 0.016, xOut: xOuterBase - 0.036, thick: 0.056 },
        { z: 0.92, y: 0.355, xIn: evalWranglerTubHalfWidth(0.92) - 0.016, xOut: xOuterBase - 0.064, thick: 0.048 },
      ]
    : [
        { z: -0.94, y: 0.355, xIn: WRANGLER_SPECS.tubHalfW - 0.016, xOut: xOuterBase - 0.062, thick: 0.048 },
        { z: -0.99, y: 0.625, xIn: WRANGLER_SPECS.tubHalfW - 0.016, xOut: xOuterBase - 0.032, thick: 0.056 },
        { z: -1.07, y: 0.865, xIn: WRANGLER_SPECS.tubHalfW - 0.016, xOut: xOuterBase - 0.008, thick: 0.068 },
        { z: -1.16, y: 0.968, xIn: WRANGLER_SPECS.tubHalfW - 0.016, xOut: xOuterBase, thick: 0.074 },
        { z: -1.30, y: 0.996, xIn: WRANGLER_SPECS.tubHalfW - 0.016, xOut: xOuterBase, thick: 0.074 },
        { z: -1.66, y: 0.996, xIn: WRANGLER_SPECS.tubHalfW - 0.016, xOut: xOuterBase, thick: 0.074 },
        { z: -1.80, y: 0.955, xIn: WRANGLER_SPECS.tubHalfW - 0.016, xOut: xOuterBase - 0.006, thick: 0.070 },
        { z: -1.89, y: 0.840, xIn: WRANGLER_SPECS.tubHalfW - 0.016, xOut: xOuterBase - 0.018, thick: 0.062 },
        { z: -1.94, y: 0.665, xIn: WRANGLER_SPECS.tubHalfW - 0.016, xOut: xOuterBase - 0.038, thick: 0.054 },
        { z: -1.97, y: 0.525, xIn: WRANGLER_SPECS.tubHalfW - 0.016, xOut: xOuterBase - 0.066, thick: 0.046 },
      ];

  const sampleProfile = (u: number) => {
    const scaled = Math.max(0, Math.min(1, u)) * (pts.length - 1);
    const i = Math.min(pts.length - 2, Math.floor(scaled));
    const f = scaled - i;
    const sf = f * f * (3 - 2 * f);
    const p0 = pts[i];
    const p1 = pts[i + 1];
    return {
      z: p0.z + (p1.z - p0.z) * sf,
      y: p0.y + (p1.y - p0.y) * sf,
      xIn: p0.xIn + (p1.xIn - p0.xIn) * sf,
      xOut: p0.xOut + (p1.xOut - p0.xOut) * sf,
      thick: p0.thick + (p1.thick - p0.thick) * sf,
    };
  };

  // Continuous smoothly rounded cross-section:
  // v ∈ [0, 0.52]: sculpted 2-tier upper wing curving outward
  // v ∈ [0.52, 0.78]: generous rounded automotive bullnose outer lip (NO harsh 90° box fold!)
  // v ∈ [0.78, 1.00]: tucked beveled underside returning smoothly into inner wheelwell
  const evalFlareCrossSection = (
    p: ReturnType<typeof sampleProfile>,
    v: number,
  ): { x: number; y: number } => {
    const span = p.xOut - p.xIn;
    if (v <= 0.52) {
      const t = v / 0.52;
      const x = p.xIn + span * (0.90 * t);
      const y = p.y + 0.012 * Math.sin(t * Math.PI) - 0.018 * Math.pow(t, 2.0);
      return { x, y };
    } else if (v <= 0.78) {
      const t = (v - 0.52) / 0.26;
      const ang = t * Math.PI; // 0 = top outer shoulder -> PI/2 = widest bullnose -> PI = bottom outer lip
      const rx = span * 0.10;
      const ry = p.thick * 0.46;
      const cx = p.xOut - rx;
      const cy = p.y - 0.018 - ry;
      return {
        x: cx + Math.sin(ang) * rx,
        y: cy + Math.cos(ang) * ry,
      };
    } else {
      const t = (v - 0.78) / 0.22;
      const xStart = p.xOut - span * 0.10;
      const yStart = p.y - 0.018 - p.thick * 0.92;
      const x = xStart + (p.xIn - xStart) * t;
      const y = yStart + 0.016 * t;
      return { x, y };
    }
  };

  // Single unbroken rounded flare shell loft (smooth continuous normals across top, bullnose, & lower chamfer!)
  const flareShellGeo = buildLoftedPatch(
    44,
    20,
    (u, v) => {
      const p = sampleProfile(u);
      const cs = evalFlareCrossSection(p, v);
      return [side * cs.x, cs.y, p.z];
    },
    { flipWinding: side === 1 },
  );
  const flareShell = new THREE.Mesh(flareShellGeo, mats.hardtopMatteBlack);
  flareShell.castShadow = true;
  flareShell.receiveShadow = true;
  group.add(flareShell);

  // Crisp subtle black rubber body-to-flare welt seal bead hugging body tub
  const weltPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 26; i++) {
    const p = sampleProfile(i / 26);
    weltPts.push(new THREE.Vector3(side * (p.xIn + 0.015), p.y + 0.002, p.z));
  }
  group.add(new THREE.Mesh(buildTrimTube(weltPts, 0.0065, 32, 6), mats.glossBlackPanel));

  // Solid smoothly contoured front & rear end-caps sealing both flare tips
  for (const [uCap, flipCap] of [
    [0, side === -1],
    [1, side === 1],
  ] as const) {
    const p = sampleProfile(uCap);
    const capGeo = buildLoftedPatch(
      8,
      3,
      (u, v) => {
        const topPt = evalFlareCrossSection(p, u * 0.62);
        const botPt = evalFlareCrossSection(p, 1.0 - u * 0.34);
        const x = botPt.x + (topPt.x - botPt.x) * v;
        const y = botPt.y + (topPt.y - botPt.y) * v;
        // Subtle outward bullnose bulge on the end-cap so it reads rounded, not flat-cut!
        const zBulge = (uCap === 0 ? 1 : -1) * 0.010 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI);
        return [side * x, y, p.z + zBulge];
      },
      { flipWinding: flipCap },
    );
    group.add(new THREE.Mesh(capGeo, mats.hardtopMatteBlack));
  }

  return group;
}

/**
 * Builds one separate hinged sculpted JL Wrangler Rubicon door with:
 * - Sculpted steel door skin with continuous JL upper beltline character crease & beveled edges
 * - Sculpted 2-piece external matte-black Jeep door hinges with silver Torx bolts
 * - Contoured matte-black grab door handle with thumb button
 * - Flat beveled body-color JL upper window frame + dark rubber weatherstrip gasket + tinted glass
 * - Contoured JL aerodynamic trail mirrors with integrated LED side turn strip on front doors
 */
function buildWranglerSingleDoor(spec: DoorSpec, mats: CarMaterials): THREE.Group {
  const doorGroup = new THREE.Group();
  doorGroup.name = spec.nodeName;
  doorGroup.position.set(spec.hingeX, spec.hingeY, spec.hingeZ);

  const { side, zFront, zRear, hingeX, hingeY, hingeZ, isFront } = spec;
  const paint = mats.wranglerBodyPaint;
  const xOuter = WRANGLER_SPECS.tubHalfW;
  const yBot = WRANGLER_SPECS.rockerY + 0.045;
  const yBelt = WRANGLER_SPECS.beltY;
  const thickness = 0.072;

  // 1. Sculpted JL outer steel door skin with continuous beltline crease & subtle edge bevel roll
  const outerGeo = buildLoftedPatch(
    24,
    18,
    (u, v) => {
      const z = zRear + (zFront - zRear) * u;
      const y = yBot + (yBelt - yBot) * v;
      const shutRoll = -0.006 * (Math.pow(Math.max(0, (0.04 - u) / 0.04), 2) + Math.pow(Math.max(0, (u - 0.96) / 0.04), 2));
      const x = xOuter + evalWranglerBodySideOffset(v) + shutRoll;
      return [side * x - hingeX, y - hingeY, z - hingeZ];
    },
    { flipWinding: side === 1, uvScale: [1.5, 1.0] },
  );
  const outerMesh = new THREE.Mesh(outerGeo, paint);
  outerMesh.name = `${spec.nodeName}_OuterSkin`;
  outerMesh.castShadow = true;
  outerMesh.receiveShadow = true;
  doorGroup.add(outerMesh);

  // Dark molded interior door card + solid painted jamb caps
  const innerGeo = buildLoftedPatch(
    8,
    8,
    (u, v) => {
      const z = zRear + 0.012 + (zFront - zRear - 0.024) * u;
      const y = yBot + 0.012 + (yBelt - yBot - 0.024) * v;
      return [side * (xOuter - thickness) - hingeX, y - hingeY, z - hingeZ];
    },
    { flipWinding: side === -1 },
  );
  doorGroup.add(new THREE.Mesh(innerGeo, mats.interiorDark));

  for (const edgeZ of [zFront, zRear]) {
    const isFrontEdge = edgeZ === zFront;
    const capGeo = buildLoftedPatch(
      2,
      8,
      (u, v) => {
        const y = yBot + (yBelt - yBot) * v;
        const xEdge = xOuter + evalWranglerBodySideOffset(v) - 0.006;
        return [side * (xEdge - u * thickness) - hingeX, y - hingeY, edgeZ - hingeZ];
      },
      { flipWinding: isFrontEdge ? side === 1 : side === -1 },
    );
    doorGroup.add(new THREE.Mesh(capGeo, paint));
  }

  // 2. SCULPTED 2-PIECE EXTERNAL MATTE-BLACK JL JEEP DOOR HINGES WITH SILVER TORX BOLT HEADS!
  const strapGeo = buildBeveledBoxGeo(0.016, 0.044, 0.098, 0.008, 0.003);
  const pinGeo = new THREE.CylinderGeometry(0.013, 0.013, 0.056, 12);
  const boltGeo = new THREE.CylinderGeometry(0.0045, 0.0045, 0.008, 6);
  boltGeo.rotateZ(Math.PI * 0.5);

  for (const hy of [0.56, 0.96]) {
    const vH = (hy - yBot) / (yBelt - yBot);
    const xH = xOuter + evalWranglerBodySideOffset(vH);
    const hingeGroup = new THREE.Group();
    hingeGroup.position.set(side * (xH + 0.007) - hingeX, hy - hingeY, zFront - 0.042 - hingeZ);

    const strap = new THREE.Mesh(strapGeo, mats.satinBlackTrim);
    hingeGroup.add(strap);

    const pin = new THREE.Mesh(pinGeo, mats.satinBlackTrim);
    pin.position.set(side * 0.005, 0, 0.038);
    hingeGroup.add(pin);

    // Dual exposed Torx bolt heads on hinge leaf
    for (const bz of [-0.024, 0.006]) {
      const bolt = new THREE.Mesh(boltGeo, mats.wheelRimLip);
      bolt.position.set(side * 0.009, 0, bz);
      hingeGroup.add(bolt);
    }
    doorGroup.add(hingeGroup);
  }

  // 3. Contoured JL Rubicon Pull Door Handle with Recessed Finger Pocket & Thumb Push-Button!
  const handleZ = zRear + (zFront - zRear) * 0.16;
  const vHandle = (yBelt - 0.135 - yBot) / (yBelt - yBot);
  const xHandle = xOuter + evalWranglerBodySideOffset(vHandle);
  const handleGroup = new THREE.Group();
  handleGroup.position.set(side * (xHandle + 0.008) - hingeX, yBelt - 0.135 - hingeY, handleZ - hingeZ);

  const handleBase = new THREE.Mesh(buildBeveledBoxGeo(0.020, 0.044, 0.185, 0.010, 0.004), mats.satinBlackTrim);
  handleGroup.add(handleBase);
  const grabBar = new THREE.Mesh(buildBeveledBoxGeo(0.018, 0.026, 0.132, 0.006, 0.004), mats.hardtopMatteBlack);
  grabBar.position.set(side * 0.014, 0, 0.012);
  handleGroup.add(grabBar);
  const thumbBtn = new THREE.Mesh(buildBeveledBoxGeo(0.014, 0.020, 0.026, 0.004, 0.002), mats.glossBlackPanel);
  thumbBtn.position.set(side * 0.011, 0, -0.068);
  handleGroup.add(thumbBtn);
  doorGroup.add(handleGroup);

  // 4. Sculpted Flat-Beveled Body-Color JL Upper Door Window Frame + Dark Rubber Seal + Tinted Glass!
  const wsTop = evalWranglerWindshieldPoint(1.0);
  const yTop = WRANGLER_SPECS.roofY - 0.028;
  const xTop = WRANGLER_SPECS.roofHalfW + 0.004;

  const evalDoorFramePt = (u: number, v: number, xOffset = 0): [number, number, number] => {
    const zBotEdge = zRear + 0.014 + (zFront - zRear - 0.028) * u;
    const zFrontTop = isFront ? wsTop.z - 0.022 : zFront - 0.014;
    const zTopEdge = zRear + 0.014 + (zFrontTop - (zRear + 0.014)) * u;
    const z = zBotEdge + (zTopEdge - zBotEdge) * v;
    const y = yBelt + (yTop - yBelt) * v;
    const x = (xOuter - 0.012) + (xTop - (xOuter - 0.012)) * v + xOffset;
    return [side * x - hingeX, y - hingeY, z - hingeZ];
  };

  // Build flat-faced painted automotive upper door frame bands (top, front pillar, rear pillar)
  const buildFrameBand = (
    u0: number,
    u1: number,
    v0: number,
    v1: number,
    xOff: number,
    mat: THREE.Material,
  ) => {
    const g = buildLoftedPatch(
      6,
      6,
      (u, v) => evalDoorFramePt(u0 + (u1 - u0) * u, v0 + (v1 - v0) * v, xOff),
      { flipWinding: side === 1 },
    );
    const m = new THREE.Mesh(g, mat);
    m.castShadow = true;
    doorGroup.add(m);
  };

  // Outer painted metal window frame rails (clean flat-beveled automotive profile!)
  buildFrameBand(0.0, 1.0, 0.90, 1.0, 0.002, paint); // top header
  buildFrameBand(0.0, 0.075, 0.0, 1.0, 0.002, paint); // rear pillar
  buildFrameBand(0.925, 1.0, 0.0, 1.0, 0.002, paint); // front / A-pillar rail

  // Inner dark rubber perimeter window weatherstrip gasket
  buildFrameBand(0.072, 0.928, 0.865, 0.905, -0.005, mats.glossBlackPanel);
  buildFrameBand(0.072, 0.105, 0.0, 0.875, -0.005, mats.glossBlackPanel);
  buildFrameBand(0.895, 0.928, 0.0, 0.875, -0.005, mats.glossBlackPanel);

  // Tinted recessed Wrangler door window glass
  const glassGeo = buildLoftedPatch(
    8,
    8,
    (u, v) => evalDoorFramePt(0.095 + u * 0.81, 0.02 + v * 0.855, -0.012),
    { flipWinding: side === 1 },
  );
  const glassMesh = new THREE.Mesh(glassGeo, mats.tintedGlass);
  glassMesh.renderOrder = 2;
  doorGroup.add(glassMesh);

  // Matte-black horizontal rubber beltline weatherstrip wipe strip
  const stripPts = [
    new THREE.Vector3(side * (xOuter - 0.005) - hingeX, yBelt + 0.005 - hingeY, zRear + 0.012 - hingeZ),
    new THREE.Vector3(side * (xOuter - 0.005) - hingeX, yBelt + 0.005 - hingeY, zFront - 0.012 - hingeZ),
  ];
  doorGroup.add(new THREE.Mesh(buildTrimTube(stripPts, 0.009, 10, 6), mats.satinBlackTrim));

  // 5. Contoured Aerodynamic JL Wrangler Trail Mirrors on Front Doors (Beveled Housing + LED Turn Strip!)
  if (isFront) {
    const mirrorGroup = new THREE.Group();
    mirrorGroup.name = `${spec.nodeName}_TrailMirror`;
    mirrorGroup.position.set(side * (xOuter - 0.012) - hingeX, yBelt + 0.048 - hingeY, zFront - 0.12 - hingeZ);

    // Molded A-pillar corner sail base bracket
    const sailBase = new THREE.Mesh(buildBeveledBoxGeo(0.036, 0.105, 0.115, 0.014, 0.005), mats.hardtopMatteBlack);
    sailBase.position.set(side * 0.012, 0.015, 0.018);
    mirrorGroup.add(sailBase);

    // Tapered sculptural horizontal mirror support arm
    const arm = new THREE.Mesh(buildBeveledBoxGeo(0.115, 0.036, 0.046, 0.010, 0.005), mats.satinBlackTrim);
    arm.position.set(side * 0.068, 0.015, 0.004);
    mirrorGroup.add(arm);

    // Beveled rounded-corner JL Wrangler mirror housing
    const head = new THREE.Mesh(buildBeveledBoxGeo(0.165, 0.135, 0.068, 0.026, 0.012), mats.hardtopMatteBlack);
    head.position.set(side * 0.155, 0.048, -0.012);
    head.rotation.y = side * -0.10;
    head.castShadow = true;
    mirrorGroup.add(head);

    // Subtle integrated amber LED mirror turn indicator strip on leading outer edge
    const ledStrip = new THREE.Mesh(buildBeveledBoxGeo(0.085, 0.012, 0.014, 0.004, 0.002), mats.amberMarker);
    ledStrip.position.set(side * 0.165, 0.048, 0.020);
    ledStrip.rotation.y = side * -0.10;
    mirrorGroup.add(ledStrip);

    // Reflective rounded mirror glass face
    const mGlassGeo = buildBeveledBoxGeo(0.138, 0.110, 0.006, 0.018, 0.001);
    const mGlass = new THREE.Mesh(mGlassGeo, mats.chromeTrim);
    mGlass.position.set(side * 0.152, 0.048, -0.044);
    mGlass.rotation.y = side * -0.10;
    mirrorGroup.add(mGlass);

    doorGroup.add(mirrorGroup);
  }

  return doorGroup;
}

/**
 * SEPARATE PART: Sculpted JL Wrangler Rubicon 392 Power-Dome Hood (`Hood_Engine_Roof`)
 * Features 48mm rolled side shoulders, raised central Rubicon power dome & scoop mouth,
 * dual contoured Rubicon hood louver vents, fold-down windshield bump-stops, & 2-piece external hood latches!
 */
function buildWranglerHood(mats: CarMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Hood_Engine_Roof';
  group.position.set(...WRANGLER_HOOD_HINGE);

  const localRoot = new THREE.Group();
  localRoot.name = 'Hood_Engine_Roof_Geometry';
  localRoot.position.set(-WRANGLER_HOOD_HINGE[0], -WRANGLER_HOOD_HINGE[1], -WRANGLER_HOOD_HINGE[2]);
  group.add(localRoot);

  const paint = mats.wranglerBodyPaint;
  const zCowl = WRANGLER_SPECS.zCowl;
  const zNose = WRANGLER_SPECS.zGrilleFront - 0.004;

  // 1. Sculpted JL Rubicon hood panel with rolled 48mm shoulders + raised beveled central Rubicon 392 power dome!
  const evalHoodSurfaceY = (z: number, absU: number, v: number): number => {
    const baseY = evalWranglerHoodY(z);
    // Smooth automotive 48mm rolled shoulder bevel down to side cowls
    const shoulderRoll = -0.072 * Math.pow(Math.max(0, (absU - 0.74) / 0.26), 2.1);
    const crownArch = 0.018 * (1 - absU * absU);

    // Signature Rubicon 392 / JL sculpted raised central power-dome plateau with crisp side bevels!
    const domeWidthMask = 1 - Math.pow(Math.min(1, absU / 0.44), 4.5);
    const domeLenMask =
      Math.min(1, Math.max(0, (v - 0.04) / 0.14)) *
      Math.min(1, Math.max(0, (0.90 - v) / 0.12));
    const powerDome = 0.040 * domeWidthMask * domeLenMask;

    // Smooth automotive rolled front leading nose lip mating seamlessly onto the 7-slot grille!
    const noseRoll = -0.032 * Math.pow(Math.max(0, (v - 0.86) / 0.14), 2.0);
    return baseY + crownArch + powerDome + shoulderRoll + noseRoll;
  };

  const hoodGeo = buildLoftedPatch(
    48,
    30,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);
      // Curve hood front outer corners seamlessly onto the rounded JL 7-slot grille brow!
      const cornerBack = -0.078 * Math.pow(Math.max(0, (absU - 0.56) / 0.44), 2.15) - 0.014;
      const zFrontAtU = zNose + cornerBack;
      const z = zCowl + (zFrontAtU - zCowl) * v;
      const hw = evalWranglerTubHalfWidth(z) - 0.002;
      const x = sU * hw;
      const y = evalHoodSurfaceY(z, absU, v);
      return [x, y, z];
    },
    { flipWinding: true, uvScale: [2.2, 2.2] },
  );
  const hoodMesh = new THREE.Mesh(hoodGeo, paint);
  hoodMesh.name = 'Wrangler_Hood_Panel';
  hoodMesh.castShadow = true;
  hoodMesh.receiveShadow = true;
  localRoot.add(hoodMesh);

  // Tucked dark underside insulation liner (inset strictly inside painted hood perimeter — ZERO dark edge peek!)
  const linerGeo = buildLoftedPatch(
    24,
    16,
    (u, v) => {
      const sU = (u * 2 - 1) * 0.92;
      const absU = Math.abs(sU);
      const cornerBack = -0.078 * Math.pow(Math.max(0, (absU - 0.56) / 0.44), 2.15) - 0.045;
      const zFrontAtU = zNose + cornerBack;
      const z = (zCowl + 0.04) + (zFrontAtU - (zCowl + 0.04)) * v;
      const hw = evalWranglerTubHalfWidth(z) - 0.016;
      const x = sU * hw;
      const y = evalHoodSurfaceY(z, absU, v) - 0.014;
      return [x, y, z];
    },
    { flipWinding: false },
  );
  localRoot.add(new THREE.Mesh(linerGeo, mats.interiorDark));

  // Center Rubicon 392 Power-Dome Front Air-Intake Mouth Bezel (matte-black honeycomb scoop lip!)
  const scoopZ = zCowl + (zNose - zCowl) * 0.84;
  const scoopY = evalHoodSurfaceY(scoopZ, 0.0, 0.80) - 0.008;
  const scoopHousing = new THREE.Mesh(buildBeveledBoxGeo(0.42, 0.038, 0.068, 0.012, 0.005), mats.hardtopMatteBlack);
  scoopHousing.position.set(0, scoopY, scoopZ);
  scoopHousing.rotation.x = 0.18;
  localRoot.add(scoopHousing);
  const scoopMesh = new THREE.Mesh(buildBeveledBoxGeo(0.36, 0.022, 0.018, 0.006, 0.002), mats.honeycombGrille);
  scoopMesh.position.set(0, scoopY - 0.002, scoopZ + 0.028);
  scoopMesh.rotation.x = 0.18;
  localRoot.add(scoopMesh);

  // Twin Sculpted Recessed Rubicon Hood Heat-Extractor Louver Vents flanking the power dome!
  const ventFrameGeo = buildBeveledBoxGeo(0.175, 0.016, 0.43, 0.024, 0.005);
  const ventMeshGeo = buildBeveledBoxGeo(0.132, 0.018, 0.36, 0.014, 0.002);
  const slatGeo = buildBeveledBoxGeo(0.128, 0.009, 0.022, 0.004, 0.002);

  for (const side of [-1, 1] as const) {
    const ventGroup = new THREE.Group();
    ventGroup.name = `Wrangler_Rubicon_HoodVent_${side === 1 ? 'L' : 'R'}`;
    const vz = 1.44;
    const vy = evalHoodSurfaceY(vz, 0.44, 0.44) + 0.006;
    ventGroup.position.set(side * 0.34, vy, vz);
    ventGroup.rotation.x = 0.042;
    ventGroup.rotation.z = side * -0.05;
    ventGroup.rotation.y = side * -0.07;

    ventGroup.add(new THREE.Mesh(ventFrameGeo, mats.hardtopMatteBlack));
    const meshPlate = new THREE.Mesh(ventMeshGeo, mats.honeycombGrille);
    meshPlate.position.y = 0.002;
    ventGroup.add(meshPlate);
    for (let s = -2; s <= 2; s++) {
      const slat = new THREE.Mesh(slatGeo, mats.satinBlackTrim);
      slat.position.set(0, 0.010, s * 0.064);
      slat.rotation.x = -0.35;
      ventGroup.add(slat);
    }
    localRoot.add(ventGroup);
  }

  // Twin Sculpted Windshield Fold-Down Bumper Rests + Center Washer Nozzle on Rear Hood!
  const bumpStopGeo = buildBeveledBoxGeo(0.044, 0.024, 0.105, 0.010, 0.005);
  for (const side of [-1, 1] as const) {
    const stop = new THREE.Mesh(bumpStopGeo, mats.hardtopMatteBlack);
    stop.position.set(side * 0.21, evalHoodSurfaceY(1.06, 0.26, 0.13) + 0.010, 1.06);
    localRoot.add(stop);
  }

  // Sculpted 2-Piece External JL Wrangler Rubber/Metal Hood Clasp Latches on Both Front Sides!
  for (const side of [-1, 1] as const) {
    const lz = 1.88;
    const lw = evalWranglerTubHalfWidth(lz);
    const lGroup = new THREE.Group();
    lGroup.position.set(side * (lw + 0.006), evalWranglerHoodY(lz) - 0.068, lz);
    lGroup.add(new THREE.Mesh(buildBeveledBoxGeo(0.020, 0.068, 0.036, 0.006, 0.003), mats.satinBlackTrim));
    const clasp = new THREE.Mesh(buildBeveledBoxGeo(0.024, 0.018, 0.028, 0.004, 0.002), mats.wheelRimLip);
    clasp.position.set(side * 0.004, 0.005, 0);
    lGroup.add(clasp);
    localRoot.add(lGroup);
  }

  return group;
}

/**
 * Builds the Modern 2024+ JL Wrangler Rubicon Front End + SEPARATE `Headlights_Assembly`:
 * - True 3D sculpted curved body-color keystone grille shell that tapers inward toward the steel bumper,
 *   wraps smoothly around the corners with generous bevel rolls, and tucks flush beneath the rolled hood brow (ZERO horns!)
 * - Sleek 2024+ Rubicon wide dark-charcoal wraparound 7-slot grille insert hugging the 9" round LED headlamps,
 *   with 7 sculpted neutral-grey chamfered capsule slots & recessed lower chin air-intake dam
 * - Faceted stealth-profile 3-piece Rubicon Steel Front Bumper with chamfered lower corners, recessed fog pockets,
 *   wider sculpted bull-bar hoop, forged Rubicon Red recovery hooks, & tucked satin-gunmetal angled skid plate!
 */
function buildWranglerFront(mats: CarMaterials): {
  frontGroup: THREE.Group;
  headlightsGroup: THREE.Group;
  beamAnchors: { position: [number, number, number]; target: [number, number, number] }[];
  haloPositions: [number, number, number][];
} {
  const group = new THREE.Group();
  group.name = 'Wrangler_Front_Assembly';

  const headlightsGroup = new THREE.Group();
  headlightsGroup.name = 'Headlights_Assembly';
  const beamAnchors: { position: [number, number, number]; target: [number, number, number] }[] = [];
  const haloPositions: [number, number, number][] = [];

  const paint = mats.wranglerBodyPaint;
  const zG = WRANGLER_SPECS.zGrilleFront;
  const grilleHW = WRANGLER_SPECS.hoodFrontHalfW;

  // 1. TRUE 3D SCULPTED MODERN 2024+ JL WRANGLER KEYSTONE BODY-COLOR GRILLE SHELL!
  // Matches rolled hood shoulder height cleanly (tucked 6mm under hood lip — ZERO protruding sharp corners!),
  // tapers gracefully inward below the headlights like a real JL grille, and rolls smoothly back around edges!
  const evalGrilleTopY = (absU: number): number => {
    const crown = 0.012 * (1 - absU * absU);
    const shoulderRoll = -0.072 * Math.pow(Math.max(0, (absU - 0.72) / 0.28), 2.05);
    return 1.124 + crown + shoulderRoll;
  };
  const evalGrilleHalfW = (v: number): number => {
    // Classic JL Wrangler keystone profile: full width at upper headlight brow, tapering inward toward bumper!
    const lowerKeystoneTaper = -0.068 * Math.pow(Math.max(0, (0.46 - v) / 0.46), 1.55);
    const topCornerEase = -0.016 * Math.pow(Math.max(0, (v - 0.86) / 0.14), 2.0);
    return grilleHW + lowerKeystoneTaper + topCornerEase;
  };
  const evalGrilleZ = (absU: number, v: number): number => {
    const centerBow = 0.018 * (1 - absU * absU);
    // Iconic JL Wrangler subtle mid-grille backward aero kink!
    const upperKink = -0.036 * Math.pow(Math.max(0, (v - 0.54) / 0.46), 1.35);
    // Generous rounded automotive outer corner wrap (NO paper-thin flat rectangle edge!)
    const cornerRoll = -0.088 * Math.pow(Math.max(0, (absU - 0.56) / 0.44), 2.15);
    const topRoll = -0.022 * Math.pow(Math.max(0, (v - 0.86) / 0.14), 2.0);
    const botRoll = -0.018 * Math.pow(Math.max(0, (0.10 - v) / 0.10), 2.0);
    return zG + centerBow + upperKink + cornerRoll + topRoll + botRoll;
  };

  const grillePlateGeo = buildLoftedPatch(
    52,
    26,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);
      const x = sU * evalGrilleHalfW(v);
      const yTop = evalGrilleTopY(absU);
      const yBot = 0.555 + 0.012 * Math.pow(absU, 2.0);
      const y = yBot + (yTop - yBot) * v;
      const z = evalGrilleZ(absU, v);
      return [x, y, z];
    },
    { flipWinding: false, uvScale: [1.8, 0.9] },
  );
  const grilleMesh = new THREE.Mesh(grillePlateGeo, paint);
  grilleMesh.name = 'Wrangler_7Slot_Grille_Face';
  grilleMesh.castShadow = true;
  grilleMesh.receiveShadow = true;
  group.add(grilleMesh);

  // Smoothly rolled top grille return lip tucking cleanly under the Rubicon hood brow (dark recessed shutline shadow!)
  const grilleTopLipGeo = buildLoftedPatch(
    40,
    6,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);
      const x = sU * evalGrilleHalfW(1.0);
      const yTop = evalGrilleTopY(absU);
      const zFront = evalGrilleZ(absU, 1.0);
      const z = zFront - v * 0.082;
      const y = yTop + 0.004 * Math.sin(v * Math.PI) - 0.008 * v;
      return [x, y, z];
    },
    { flipWinding: false },
  );
  group.add(new THREE.Mesh(grilleTopLipGeo, paint));

  // Solid rounded side wrap-back cheeks tying curved grille edges seamlessly back into engine cowls!
  for (const side of [-1, 1] as const) {
    const sideWrapGeo = buildLoftedPatch(
      8,
      20,
      (u, v) => {
        const hwEdge = evalGrilleHalfW(v);
        const yTop = evalGrilleTopY(1.0);
        const yBot = 0.567;
        const y = yBot + (yTop - yBot) * v;
        const zEdge = evalGrilleZ(1.0, v);
        const zBack = zEdge - 0.085;
        const x = side * (hwEdge + 0.004 * Math.sin(u * Math.PI * 0.5) - 0.004 * u);
        const z = zEdge + (zBack - zEdge) * u;
        return [x, y, z];
      },
      { flipWinding: side === -1 },
    );
    const sw = new THREE.Mesh(sideWrapGeo, paint);
    sw.castShadow = true;
    sw.receiveShadow = true;
    group.add(sw);
  }

  // Tucked dark radiator core strictly behind the curved keystone grille shell
  const grilleBack = new THREE.Mesh(new THREE.BoxGeometry(grilleHW * 1.56, 0.46, 0.08), mats.interiorDark);
  grilleBack.position.set(0, 0.84, zG - 0.135);
  group.add(grilleBack);

  // Sculpted side tapered engine cowls with matching JL upper beltline crease + side louver vent + Trail-Rated badge!
  for (const side of [-1, 1] as const) {
    const zCornerFront = evalGrilleZ(1.0, 0.65) - 0.02;
    const cowlSideGeo = buildLoftedPatch(
      26,
      14,
      (u, v) => {
        const z = WRANGLER_SPECS.doorFrontZStart + (zCornerFront - WRANGLER_SPECS.doorFrontZStart) * u;
        const hw = evalWranglerTubHalfWidth(z);
        const yBot = z > 1.05 ? 0.565 : WRANGLER_SPECS.rockerY + 0.045;
        const yTop = evalWranglerHoodY(z) - 0.044;
        const y = yBot + (yTop - yBot) * v;
        // Fade JL beltline crease smoothly into the front cowl
        const creaseMask = Math.max(0, 1 - u * 1.4);
        const sideSculpt = evalWranglerBodySideOffset(v) * creaseMask;
        return [side * (hw + sideSculpt), y, z];
      },
      { flipWinding: side === 1 },
    );
    const cowlSide = new THREE.Mesh(cowlSideGeo, paint);
    cowlSide.castShadow = true;
    cowlSide.receiveShadow = true;
    group.add(cowlSide);

    // Sculpted JL Front Fender Side Air-Extraction Louver Vent (beveled frame + 4 crisp angled louver slats!)
    const ventZ = 0.99;
    const ventW = evalWranglerTubHalfWidth(ventZ);
    const sideVentGroup = new THREE.Group();
    sideVentGroup.position.set(side * (ventW + 0.004), 1.015, ventZ);
    sideVentGroup.add(new THREE.Mesh(buildBeveledBoxGeo(0.016, 0.148, 0.072, 0.012, 0.004), mats.hardtopMatteBlack));
    for (let s = -1.5; s <= 1.5; s += 1.0) {
      const slat = new THREE.Mesh(buildBeveledBoxGeo(0.018, 0.011, 0.052, 0.003, 0.002), mats.satinWheelAlloy);
      slat.position.set(side * 0.003, s * 0.026, 0);
      sideVentGroup.add(slat);
    }
    group.add(sideVentGroup);

    // Signature Circular Silver "Trail Rated 4x4" Fender Badge right below the side vent!
    const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.007, 18), mats.chromeTrim);
    badge.rotation.z = Math.PI * 0.5;
    badge.position.set(side * (ventW + 0.006), 0.900, ventZ + 0.008);
    group.add(badge);
    const badgeCore = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.009, 16), mats.rubiconRedTowHook);
    badgeCore.rotation.z = Math.PI * 0.5;
    badgeCore.position.set(side * (ventW + 0.007), 0.900, ventZ + 0.008);
    group.add(badgeCore);
  }

  // 2. SLEEK 2024+ JL WRANGLER RUBICON CURVED 7-SLOT WRAPAROUND FASCIA MASK!
  // Spans sleekly edge-to-edge kissing both 9" round LED headlamps, curved strictly along evalGrilleZ!
  const slotCenterY = 0.892;
  const slotCenterV = (slotCenterY - 0.555) / (1.114 - 0.555);
  const maskHalfW = 0.555;
  const maskHalfH = 0.148;

  // Curved satin-black 2024 JL upper grille fascia band hugging the curved keystone shell + headlights!
  const maskGeo = buildLoftedPatch(
    40,
    12,
    (u, v) => {
      const sU = u * 2 - 1;
      const sV = v * 2 - 1;
      // Pill/stadium outer contour wrapping smoothly around the round outer headlamps!
      const pillShrink = 1 - 0.14 * Math.pow(Math.abs(sU), 4.0) * (1 - Math.abs(sV) * 0.2);
      const yOff = sV * maskHalfH * pillShrink;
      const x = sU * maskHalfW;
      const absU = Math.min(1, Math.abs(x) / grilleHW);
      const y = slotCenterY + yOff;
      const vGrid = Math.max(0, Math.min(1, (y - 0.555) / (1.114 - 0.555)));
      // Smooth chamfered perimeter bevel hugging flush onto the curved orange grille!
      const edgeFade =
        Math.min(1, (1 - Math.abs(sU)) * 8) * Math.min(1, (1 - Math.abs(sV)) * 5);
      const proud = 0.010 * Math.pow(edgeFade, 0.45);
      return [x, y, evalGrilleZ(absU, vGrid) + proud];
    },
    { flipWinding: false },
  );
  const maskMesh = new THREE.Mesh(maskGeo, mats.hardtopMatteBlack);
  maskMesh.name = 'Wrangler_2024_Grille_Mask';
  group.add(maskMesh);

  // Subtle refined satin-gunmetal outer trim accent framing the 7 slots cleanly between headlamps!
  const topTrimPts: THREE.Vector3[] = [];
  const botTrimPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 24; i++) {
    const sU = (i / 24) * 2 - 1;
    const x = sU * 0.405;
    const absU = Math.min(1, Math.abs(x) / grilleHW);
    const yTopM = slotCenterY + maskHalfH - 0.008;
    const yBotM = slotCenterY - maskHalfH + 0.008;
    const vTop = (yTopM - 0.555) / (1.124 - 0.555);
    const vBot = (yBotM - 0.555) / (1.124 - 0.555);
    topTrimPts.push(new THREE.Vector3(x, yTopM, evalGrilleZ(absU, vTop) + 0.012));
    botTrimPts.push(new THREE.Vector3(x, yBotM, evalGrilleZ(absU, vBot) + 0.012));
  }
  group.add(new THREE.Mesh(buildTrimTube(topTrimPts, 0.005, 24, 8), mats.satinWheelAlloy));
  group.add(new THREE.Mesh(buildTrimTube(botTrimPts, 0.005, 24, 8), mats.satinWheelAlloy));

  // EXACTLY 7 SLEEK 2024+ JL WRANGLER ROUNDED-CAPSULE SLOTS FOLLOWING THE CURVED GRILLE ARC!
  const slotCount = 7;
  const slotSpanX = 0.80;
  const pitch = slotSpanX / slotCount;
  const slotW = pitch * 0.70;
  const slotH = 0.242;

  const slotBezelGeo = buildBeveledFrameGeo(
    slotW + 0.014,
    slotH + 0.016,
    slotW - 0.010,
    slotH - 0.012,
    0.028,
    0.020,
    0.018,
    0.0035,
  );
  const slotMeshGeo = buildBeveledBoxGeo(slotW - 0.008, slotH - 0.010, 0.012, 0.020, 0.002);

  for (let i = 0; i < slotCount; i++) {
    const sx = -slotSpanX * 0.5 + (i + 0.5) * pitch;
    const absU = Math.abs(sx) / grilleHW;
    const sz = evalGrilleZ(absU, slotCenterV);
    const slotYaw = -Math.sign(sx) * Math.pow(absU, 1.5) * 0.14;

    // Refined 2024 Rubicon satin-neutral-grey thin capsule bezel
    const bezel = new THREE.Mesh(slotBezelGeo, mats.satinWheelAlloy);
    bezel.position.set(sx, slotCenterY, sz + 0.012);
    bezel.rotation.x = -0.055;
    bezel.rotation.y = slotYaw;
    group.add(bezel);

    // Deep dark recessed honeycomb intake mesh inside each capsule slot
    const meshSlot = new THREE.Mesh(slotMeshGeo, mats.honeycombGrille);
    meshSlot.position.set(sx, slotCenterY, sz + 0.009);
    meshSlot.rotation.x = -0.055;
    meshSlot.rotation.y = slotYaw;
    group.add(meshSlot);
  }

  // Sculpted Lower Chin Radiator Air-Intake Recess below the 7 slots (breaks up lower orange fascia!)
  const chinIntakeY = 0.652;
  const chinIntakeV = (chinIntakeY - 0.555) / (1.114 - 0.555);
  const chinZ = evalGrilleZ(0, chinIntakeV);
  const chinShape = new THREE.Shape();
  chinShape.moveTo(-0.34, -0.036);
  chinShape.lineTo(0.34, -0.036);
  chinShape.quadraticCurveTo(0.37, -0.036, 0.38, -0.012);
  chinShape.lineTo(0.41, 0.024);
  chinShape.quadraticCurveTo(0.415, 0.036, 0.39, 0.036);
  chinShape.lineTo(-0.39, 0.036);
  chinShape.quadraticCurveTo(-0.415, 0.036, -0.41, 0.024);
  chinShape.lineTo(-0.38, -0.012);
  chinShape.quadraticCurveTo(-0.37, -0.036, -0.34, -0.036);

  const chinBezel = new THREE.Mesh(buildBeveledShapeGeo(chinShape, 0.022, 0.005), mats.hardtopMatteBlack);
  chinBezel.position.set(0, chinIntakeY, chinZ + 0.002);
  group.add(chinBezel);
  const chinMesh = new THREE.Mesh(buildBeveledBoxGeo(0.68, 0.048, 0.014, 0.012, 0.002), mats.honeycombGrille);
  chinMesh.position.set(0, chinIntakeY, chinZ + 0.008);
  group.add(chinMesh);

  // 3. SEPARATE PART: DEEPLY COUNTER-SUNK 9" ROUND JL LED HALO HEADLAMPS + BUMPER FOGS + FENDER LED DRL BARS!
  for (const side of [-1, 1] as const) {
    const hx = side * 0.542;
    const hy = slotCenterY;
    const absUH = Math.abs(hx) / grilleHW;
    const hz = evalGrilleZ(absUH, slotCenterV) + 0.004;

    const headGroup = new THREE.Group();
    headGroup.name = `Wrangler_Round_LED_Headlamp_${side === 1 ? 'L' : 'R'}`;
    headGroup.position.set(hx, hy, hz);
    headGroup.rotation.y = side * 0.16;
    headGroup.rotation.x = -0.045;

    // Molded stepped satin-black outer circular pocket trim ring hugging curved grille flush!
    const outerPocket = new THREE.Mesh(new THREE.TorusGeometry(0.114, 0.015, 14, 40), mats.hardtopMatteBlack);
    outerPocket.position.z = 0.006;
    headGroup.add(outerPocket);

    const innerChromeRing = new THREE.Mesh(new THREE.TorusGeometry(0.100, 0.005, 10, 36), mats.satinWheelAlloy);
    innerChromeRing.position.z = 0.013;
    headGroup.add(innerChromeRing);

    // Deep recessed glossy-black circular lamp housing bucket
    const bucketGeo = new THREE.CylinderGeometry(0.106, 0.112, 0.036, 36);
    bucketGeo.rotateX(Math.PI * 0.5);
    headGroup.add(new THREE.Mesh(bucketGeo, mats.glossBlackPanel));

    // Dark smoked optical reflector dish
    const dishGeo = new THREE.CylinderGeometry(0.095, 0.095, 0.018, 32);
    dishGeo.rotateX(Math.PI * 0.5);
    const dish = new THREE.Mesh(dishGeo, mats.headlightLens);
    dish.position.z = 0.005;
    headGroup.add(dish);

    // SIGNATURE BRIGHT WHITE 360° CIRCULAR JL WRANGLER LED HALO DRL RING!
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.087, 0.0095, 12, 40), mats.headlightLed);
    halo.position.z = 0.014;
    headGroup.add(halo);

    // Modern JL twin-segment horizontal LED optical projector bar + center projector optic
    const hBar = new THREE.Mesh(buildBeveledBoxGeo(0.146, 0.020, 0.014, 0.006, 0.002), mats.headlightLed);
    hBar.position.z = 0.013;
    headGroup.add(hBar);

    const projRing = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.014, 24), mats.chromeTrim);
    projRing.rotation.x = Math.PI * 0.5;
    projRing.position.z = 0.013;
    headGroup.add(projRing);

    const projCore = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.016, 22), mats.headlightLed);
    projCore.rotation.x = Math.PI * 0.5;
    projCore.position.z = 0.015;
    headGroup.add(projCore);

    // Domed crystal-clear polycarbonate outer headlamp lens cover
    const lensCover = new THREE.Mesh(new THREE.CircleGeometry(0.103, 36), mats.clearHeadlampGlass);
    lensCover.position.z = 0.021;
    lensCover.renderOrder = 3;
    headGroup.add(lensCover);

    headlightsGroup.add(headGroup);

    // Recessed Round Steel-Bumper LED Fog Lamp nested cleanly inside angled dark shroud pocket
    const fogGroup = new THREE.Group();
    fogGroup.name = `Wrangler_Bumper_Fog_${side === 1 ? 'L' : 'R'}`;
    fogGroup.position.set(side * 0.495, 0.498, WRANGLER_SPECS.zBumperFront - 0.006);
    fogGroup.rotation.y = side * 0.08;
    const fogPocket = new THREE.Mesh(buildBeveledBoxGeo(0.125, 0.096, 0.024, 0.020, 0.005), mats.glossBlackPanel);
    fogPocket.position.z = -0.004;
    fogGroup.add(fogPocket);
    const fogBezel = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.007, 10, 24), mats.satinWheelAlloy);
    fogBezel.position.z = 0.006;
    fogGroup.add(fogBezel);
    const fogLed = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.014, 22), mats.headlightLed);
    fogLed.rotation.x = Math.PI * 0.5;
    fogLed.position.z = 0.003;
    fogGroup.add(fogLed);
    headlightsGroup.add(fogGroup);

    // SIGNATURE JL WRANGLER FRONT FENDER FLARE LEADING-EDGE WHITE LED DRL + AMBER TURN SIGNAL POD!
    // Contoured & tucked cleanly into the rounded leading nose of the high-clearance flare!
    const flareLedGroup = new THREE.Group();
    flareLedGroup.name = `Wrangler_FenderFlare_DRL_${side === 1 ? 'L' : 'R'}`;
    flareLedGroup.position.set(side * 0.855, 0.852, 2.094);
    flareLedGroup.rotation.y = side * 0.14;
    flareLedGroup.add(new THREE.Mesh(buildBeveledBoxGeo(0.188, 0.036, 0.030, 0.012, 0.006), mats.glossBlackPanel));
    const whiteDrl = new THREE.Mesh(buildBeveledBoxGeo(0.120, 0.015, 0.014, 0.005, 0.002), mats.headlightLed);
    whiteDrl.position.set(-side * 0.022, 0.002, 0.012);
    flareLedGroup.add(whiteDrl);
    const amberTurn = new THREE.Mesh(buildBeveledBoxGeo(0.044, 0.016, 0.014, 0.005, 0.002), mats.amberMarker);
    amberTurn.position.set(side * 0.062, 0.002, 0.012);
    flareLedGroup.add(amberTurn);
    headlightsGroup.add(flareLedGroup);

    beamAnchors.push({
      position: [hx, hy, hz + 0.04],
      target: [hx * 1.08, 0.02, hz + 7.4],
    });
    haloPositions.push([hx, hy, hz + 0.03]);
    haloPositions.push([side * 0.495, 0.498, WRANGLER_SPECS.zBumperFront + 0.015]);
  }

  // 4. FACETED STEALTH-PROFILE 3-PIECE RUBICON STEEL FRONT BUMPER + BULL BAR + WINCH + TUCKED SKID PLATE!
  // Custom beveled trapezoidal rock-crawler steel front bumper profile (angled lower approach chamfers!)
  const frontBumperShape = new THREE.Shape();
  frontBumperShape.moveTo(-0.62, -0.082);
  frontBumperShape.lineTo(0.62, -0.082);
  frontBumperShape.lineTo(0.71, -0.026);
  frontBumperShape.lineTo(0.71, 0.066);
  frontBumperShape.quadraticCurveTo(0.71, 0.084, 0.68, 0.084);
  frontBumperShape.lineTo(-0.68, 0.084);
  frontBumperShape.quadraticCurveTo(-0.71, 0.084, -0.71, 0.066);
  frontBumperShape.lineTo(-0.71, -0.026);
  frontBumperShape.closePath();

  const bumperMain = new THREE.Mesh(buildBeveledShapeGeo(frontBumperShape, 0.24, 0.016), mats.hardtopMatteBlack);
  bumperMain.position.set(0, 0.495, WRANGLER_SPECS.zBumperFront - 0.120);
  bumperMain.castShadow = true;
  bumperMain.receiveShadow = true;
  group.add(bumperMain);

  // Sculpted upper satin-black steel bumper step deck bridging seamlessly back under the grille chin
  const bumperTopDeck = new THREE.Mesh(buildBeveledBoxGeo(1.30, 0.024, 0.22, 0.016, 0.006), mats.satinBlackTrim);
  bumperTopDeck.position.set(0, 0.576, WRANGLER_SPECS.zBumperFront - 0.145);
  group.add(bumperTopDeck);

  // Sleek Sculpted Matte-Black Tubular Rubicon Grille-Guard Bull-Bar Hoop (clean low-profile trail geometry!)
  const bullBarPts = [
    new THREE.Vector3(-0.44, 0.578, WRANGLER_SPECS.zBumperFront - 0.088),
    new THREE.Vector3(-0.37, 0.728, WRANGLER_SPECS.zBumperFront - 0.044),
    new THREE.Vector3(-0.27, 0.768, WRANGLER_SPECS.zBumperFront - 0.036),
    new THREE.Vector3(0.27, 0.768, WRANGLER_SPECS.zBumperFront - 0.036),
    new THREE.Vector3(0.37, 0.728, WRANGLER_SPECS.zBumperFront - 0.044),
    new THREE.Vector3(0.44, 0.578, WRANGLER_SPECS.zBumperFront - 0.088),
  ];
  const bullBarMesh = new THREE.Mesh(buildTrimTube(bullBarPts, 0.021, 40, 12), mats.hardtopMatteBlack);
  bullBarMesh.name = 'Wrangler_Rubicon_BullBar_Hoop';
  bullBarMesh.castShadow = true;
  group.add(bullBarMesh);

  // Swept-back stealth high-clearance rock-crawler outer bumper wings + bull-bar gussets + Red Tow Hooks!
  const wingShape = new THREE.Shape();
  wingShape.moveTo(-0.14, -0.068);
  wingShape.lineTo(0.11, -0.036);
  wingShape.quadraticCurveTo(0.145, -0.028, 0.145, 0.004);
  wingShape.lineTo(0.145, 0.064);
  wingShape.quadraticCurveTo(0.145, 0.080, 0.120, 0.080);
  wingShape.lineTo(-0.14, 0.080);
  wingShape.closePath();

  for (const side of [-1, 1] as const) {
    const wingGeo = buildBeveledShapeGeo(wingShape, 0.185, 0.014);
    if (side === -1) wingGeo.scale(-1, 1, 1);
    const wing = new THREE.Mesh(wingGeo, mats.hardtopMatteBlack);
    wing.position.set(side * 0.77, 0.502, WRANGLER_SPECS.zBumperFront - 0.170);
    wing.rotation.y = side * -0.34;
    wing.castShadow = true;
    group.add(wing);

    // Bolted steel bull-bar mounting gusset plate with 2 silver hex bolts
    const flange = new THREE.Mesh(buildBeveledBoxGeo(0.082, 0.016, 0.082, 0.012, 0.004), mats.satinBlackTrim);
    flange.position.set(side * 0.44, 0.588, WRANGLER_SPECS.zBumperFront - 0.088);
    group.add(flange);

    // ICONIC POWDER-COATED RUBICON RED RECOVERY TOW HOOKS bolted atop steel bumper!
    const hookPts = [
      new THREE.Vector3(side * 0.30, 0.576, WRANGLER_SPECS.zBumperFront - 0.135),
      new THREE.Vector3(side * 0.30, 0.626, WRANGLER_SPECS.zBumperFront - 0.080),
      new THREE.Vector3(side * 0.30, 0.628, WRANGLER_SPECS.zBumperFront - 0.012),
      new THREE.Vector3(side * 0.30, 0.590, WRANGLER_SPECS.zBumperFront - 0.026),
    ];
    const hookMesh = new THREE.Mesh(buildTrimTube(hookPts, 0.019, 20, 10), mats.rubiconRedTowHook);
    hookMesh.name = `Wrangler_Rubicon_RedTowHook_Front_${side === 1 ? 'L' : 'R'}`;
    hookMesh.castShadow = true;
    group.add(hookMesh);
  }

  // Center brushed-gunmetal recessed winch fairlead + synthetic winch drum + Rubicon Red forged winch hook!
  const winchPocket = new THREE.Mesh(buildBeveledBoxGeo(0.32, 0.092, 0.024, 0.014, 0.005), mats.satinBlackTrim);
  winchPocket.position.set(0, 0.495, WRANGLER_SPECS.zBumperFront - 0.002);
  group.add(winchPocket);
  const fairlead = new THREE.Mesh(buildBeveledBoxGeo(0.26, 0.064, 0.020, 0.012, 0.004), mats.satinWheelAlloy);
  fairlead.position.set(0, 0.495, WRANGLER_SPECS.zBumperFront + 0.006);
  group.add(fairlead);
  const fairleadSlot = new THREE.Mesh(buildBeveledBoxGeo(0.185, 0.024, 0.022, 0.008, 0.002), mats.interiorDark);
  fairleadSlot.position.set(0, 0.495, WRANGLER_SPECS.zBumperFront + 0.008);
  group.add(fairleadSlot);
  const winchHook = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.0065, 8, 16), mats.rubiconRedTowHook);
  winchHook.position.set(0, 0.495, WRANGLER_SPECS.zBumperFront + 0.022);
  group.add(winchHook);

  // Tucked Sculpted Satin-Gunmetal Angled Steel Underbody Skid / Bash Plate (anchored seamlessly from bumper chin!)
  const skidShape = new THREE.Shape();
  skidShape.moveTo(-0.42, -0.19);
  skidShape.lineTo(0.42, -0.19);
  skidShape.lineTo(0.49, 0.16);
  skidShape.quadraticCurveTo(0.49, 0.19, 0.45, 0.19);
  skidShape.lineTo(-0.45, 0.19);
  skidShape.quadraticCurveTo(-0.49, 0.19, -0.49, 0.16);
  skidShape.closePath();

  const bashPlateGroup = new THREE.Group();
  bashPlateGroup.position.set(0, 0.355, WRANGLER_SPECS.zBumperFront - 0.255);
  bashPlateGroup.rotation.x = 1.06; // Angles cleanly from bumper chin (y=0.43, z=2.24) down/back to front axle!
  const skidPlateGeo = buildBeveledShapeGeo(skidShape, 0.022, 0.006);
  bashPlateGroup.add(new THREE.Mesh(skidPlateGeo, mats.satinWheelAlloy));
  for (const rx of [-0.26, -0.09, 0.09, 0.26]) {
    const rib = new THREE.Mesh(buildBeveledBoxGeo(0.026, 0.26, 0.012, 0.006, 0.003), mats.satinBlackTrim);
    rib.position.set(rx, 0, 0.012);
    bashPlateGroup.add(rib);
  }
  group.add(bashPlateGroup);

  return { frontGroup: group, headlightsGroup, beamAnchors, haloPositions };
}

/**
 * Builds the Sculpted JL Wrangler Rubicon Body Tub, Rounded Rear Corners, Full Cylindrical Wheelwell Liners,
 * 4x4 Solid-Axle Undercarriage + Red Shocks, Beveled Windshield + Wipers, 3-Piece Freedom Hardtop,
 * Bolted Black Fuel Door, Cast Swing-Gate + 33" Knobby Spare Tire + Center Backup Camera,
 * Chamfered Steel Rear Bumper, & SEPARATE `Taillights_Assembly`!
 */
function buildWranglerTubAndHardtop(mats: CarMaterials): {
  tubGroup: THREE.Group;
  taillightsGroup: THREE.Group;
  glowAnchors: [number, number, number][];
  haloPositions: [number, number, number][];
} {
  const group = new THREE.Group();
  group.name = 'Wrangler_Tub_Hardtop';

  const taillightsGroup = new THREE.Group();
  taillightsGroup.name = 'Taillights_Assembly';
  const glowAnchors: [number, number, number][] = [];
  const haloPositions: [number, number, number][] = [];

  const paint = mats.wranglerBodyPaint;
  const tubHW = WRANGLER_SPECS.tubHalfW;
  const roofHW = WRANGLER_SPECS.roofHalfW;
  const yRocker = WRANGLER_SPECS.rockerY;
  const yBelt = WRANGLER_SPECS.beltY;
  const yRoof = WRANGLER_SPECS.roofY;
  const zRear = WRANGLER_SPECS.zRearTub;
  const rearCornerR = 0.115; // Generous smooth modern JL automotive rounded rear corner radius!

  // 1. High-Clearance Flares, Sculpted Rear Quarter Tub, Full Cylindrical Wheelwell Liners, & Rock Sliders!
  const rearArchPts: Array<[number, number]> = [
    [-0.92, yRocker + 0.045],
    [-0.99, 0.62],
    [-1.12, 0.92],
    [-1.28, 0.96],
    [-1.68, 0.96],
    [-1.85, 0.91],
    [-1.96, 0.66],
    [zRear + rearCornerR, 0.42],
  ];
  const sampleRearArchY = (z: number): number => {
    for (let k = 0; k < rearArchPts.length - 1; k++) {
      const [z0, y0] = rearArchPts[k];
      const [z1, y1] = rearArchPts[k + 1];
      if (z <= z0 && z >= z1) {
        const f = (z - z0) / (z1 - z0);
        return y0 + (y1 - y0) * f;
      }
    }
    return 0.42;
  };

  for (const side of [-1, 1] as const) {
    // Sculpted 2-tier matte-black JL Rubicon front & rear outboard high-clearance fender flares!
    group.add(buildWranglerHighClearanceFlare(side, true, mats));
    group.add(buildWranglerHighClearanceFlare(side, false, mats));

    // Sculpted Punk'n Orange Rear Quarter Panel with matching JL beltline crease wrapping cleanly around rear arch!
    const rearQuarterGeo = buildLoftedPatch(
      26,
      14,
      (u, v) => {
        const z = (zRear + rearCornerR) + (WRANGLER_SPECS.doorRearZEnd - (zRear + rearCornerR)) * u;
        const yLow = sampleRearArchY(z);
        const y = yLow + (yBelt - yLow) * v;
        const vBody = Math.max(0, Math.min(1, (y - (yRocker + 0.045)) / (yBelt - (yRocker + 0.045))));
        return [side * (tubHW + evalWranglerBodySideOffset(vBody)), y, z];
      },
      { flipWinding: side === 1, uvScale: [1.4, 0.9] },
    );
    const rearQuarterMesh = new THREE.Mesh(rearQuarterGeo, paint);
    rearQuarterMesh.castShadow = true;
    rearQuarterMesh.receiveShadow = true;
    group.add(rearQuarterMesh);

    // Smoothly Rounded 88mm Automotive Rear Corner Quarter Wrap (side tub -> rear swing-gate plane, ZERO cube edge!)
    const rearCornerWrapGeo = buildLoftedPatch(
      12,
      14,
      (u, v) => {
        const ang = u * Math.PI * 0.5; // 0 = side tub (+X/-X), PI/2 = rear tailgate (-Z)
        const y = 0.42 + (yBelt - 0.42) * v;
        const vBody = Math.max(0, Math.min(1, (y - (yRocker + 0.045)) / (yBelt - (yRocker + 0.045))));
        const sideOff = evalWranglerBodySideOffset(vBody) * Math.cos(ang);
        const cx = tubHW - rearCornerR;
        const cz = zRear + rearCornerR;
        const x = side * (cx + Math.cos(ang) * rearCornerR + sideOff);
        const z = cz - Math.sin(ang) * rearCornerR;
        return [x, y, z];
      },
      { flipWinding: side === -1 },
    );
    const rearCornerWrap = new THREE.Mesh(rearCornerWrapGeo, paint);
    rearCornerWrap.castShadow = true;
    rearCornerWrap.receiveShadow = true;
    group.add(rearCornerWrap);

    // Front cowl quarter corner right ahead of front door (matching JL beltline crease!)
    const frontCornerGeo = buildLoftedPatch(
      6,
      14,
      (u, v) => {
        const z = 0.86 + 0.12 * u;
        const y = (yRocker + 0.045) + (yBelt - (yRocker + 0.045)) * v;
        const hw = evalWranglerTubHalfWidth(z);
        return [side * (hw + evalWranglerBodySideOffset(v)), y, z];
      },
      { flipWinding: side === 1 },
    );
    const frontCornerMesh = new THREE.Mesh(frontCornerGeo, paint);
    frontCornerMesh.castShadow = true;
    group.add(frontCornerMesh);

    // Painted lower rocker sill strip under doors
    const lowerSill = new THREE.Mesh(buildBeveledBoxGeo(0.055, 0.056, 1.88, 0.012, 0.004), paint);
    lowerSill.position.set(side * (tubHW - 0.036), yRocker + 0.028, -0.03);
    group.add(lowerSill);

    // Heavy-Duty Sculpted Matte-Black Rubicon Steel Rock-Slider Rail with Outer Step Tube!
    const rockRail = new THREE.Mesh(buildBeveledBoxGeo(0.088, 0.056, 1.84, 0.014, 0.008), mats.hardtopMatteBlack);
    rockRail.position.set(side * (tubHW + 0.022), yRocker - 0.008, -0.03);
    rockRail.castShadow = true;
    group.add(rockRail);
    const stepTubePts = [
      new THREE.Vector3(side * (tubHW + 0.068), yRocker - 0.014, 0.82),
      new THREE.Vector3(side * (tubHW + 0.068), yRocker - 0.014, -0.88),
    ];
    group.add(new THREE.Mesh(buildTrimTube(stepTubePts, 0.018, 12, 8), mats.satinBlackTrim));

    // FULL UPPER 180° CYLINDRICAL MOLDED MATTE-BLACK INNER WHEELWELL ARCH LINERS (strictly above axle!)
    for (const [axleZ, isFrontAxle] of [
      [WRANGLER_SPECS.frontAxleZ, true],
      [WRANGLER_SPECS.rearAxleZ, false],
    ] as const) {
      const rArch = 0.488;
      const linerW = isFrontAxle ? 0.34 : 0.30;
      // CylinderGeometry(thetaStart=0, thetaLength=PI) has x = r*sin(t) >= 0; rotateZ(+PI/2) puts y' = +x >= 0 (UPPER ARCH!)
      const archGeo = new THREE.CylinderGeometry(rArch, rArch, linerW, 24, 1, true, 0, Math.PI);
      archGeo.rotateZ(Math.PI * 0.5);
      const archMat = mats.interiorDark.clone();
      archMat.side = THREE.DoubleSide;
      const archMesh = new THREE.Mesh(archGeo, archMat);
      archMesh.position.set(side * (tubHW - 0.11), WRANGLER_SPECS.wheelRadius + 0.015, axleZ);
      group.add(archMesh);

      // Solid inner vertical wheelwell backing bulkhead sealing cabin/engine bay completely!
      const backing = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 0.96), mats.interiorDark);
      backing.position.set(side * (tubHW - 0.27), 0.72, axleZ);
      group.add(backing);

      // Authentic Rubicon Red Monotube FOX-Style Off-Road Shock Absorber + Black Coil Spring inside Wheelwell!
      const shockGroup = new THREE.Group();
      shockGroup.position.set(side * (tubHW - 0.21), 0.66, axleZ + (isFrontAxle ? -0.10 : 0.10));
      shockGroup.rotation.z = side * 0.14;
      const shockBody = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.38, 12), mats.rubiconRedTowHook);
      shockGroup.add(shockBody);
      const shockPiston = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.18, 10), mats.chromeTrim);
      shockPiston.position.y = -0.22;
      shockGroup.add(shockPiston);
      group.add(shockGroup);

      // Heavy-duty black coil spring right beside shock
      const springCoil = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.32, 12), mats.satinBlackTrim);
      springCoil.position.set(side * (tubHW - 0.21), 0.64, axleZ);
      group.add(springCoil);
    }

    // Interior door jamb sill & B/C pillar posts (tucked strictly inside cabin)
    const jambStep = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 1.84), mats.interiorDark);
    jambStep.position.set(side * (tubHW - 0.12), yRocker + 0.06, -0.03);
    group.add(jambStep);

    for (const pZ of [WRANGLER_SPECS.doorSplitZ, WRANGLER_SPECS.doorRearZEnd - 0.01]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.056, 1.40, 0.064), mats.interiorDark);
      post.position.set(side * (tubHW - 0.11), 1.07, pZ);
      group.add(post);
    }
  }

  // Iconic Matte-Black Aluminum Circular Fuel-Filler Door with 6 Silver Perimeter Torx Bolts (Left Rear Quarter!)
  const fuelDoorGroup = new THREE.Group();
  fuelDoorGroup.name = 'Wrangler_Black_Fuel_Door';
  fuelDoorGroup.position.set(tubHW + 0.008, 0.995, -1.78);
  const fuelBase = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.085, 0.014, 24), mats.hardtopMatteBlack);
  fuelBase.rotation.z = Math.PI * 0.5;
  fuelDoorGroup.add(fuelBase);
  const fuelLid = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.068, 0.018, 24), mats.satinBlackTrim);
  fuelLid.rotation.z = Math.PI * 0.5;
  fuelLid.position.x = 0.004;
  fuelDoorGroup.add(fuelLid);
  const fBoltGeo = new THREE.CylinderGeometry(0.004, 0.004, 0.008, 6);
  fBoltGeo.rotateZ(Math.PI * 0.5);
  for (let b = 0; b < 6; b++) {
    const ba = (b / 6) * Math.PI * 2;
    const fb = new THREE.Mesh(fBoltGeo, mats.chromeTrim);
    fb.position.set(0.011, Math.cos(ba) * 0.074, Math.sin(ba) * 0.074);
    fuelDoorGroup.add(fb);
  }
  group.add(fuelDoorGroup);

  // Heavy-Duty 4x4 Ladder Chassis Rails + Dana 44 Solid Front & Rear Axles with Red Differential Covers!
  for (const side of [-1, 1] as const) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.11, 3.85), mats.interiorDark);
    rail.position.set(side * 0.42, 0.34, 0.02);
    group.add(rail);
  }
  for (const axleZ of [WRANGLER_SPECS.frontAxleZ, WRANGLER_SPECS.rearAxleZ]) {
    const axleTube = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 1.54, 14), mats.satinBlackTrim);
    axleTube.rotation.z = Math.PI * 0.5;
    axleTube.position.set(0, WRANGLER_SPECS.wheelRadius - 0.02, axleZ);
    group.add(axleTube);
    const diffPumpkin = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), mats.satinBlackTrim);
    diffPumpkin.scale.set(0.95, 1.0, 0.90);
    diffPumpkin.position.set(axleZ > 0 ? -0.14 : 0.06, WRANGLER_SPECS.wheelRadius - 0.02, axleZ);
    group.add(diffPumpkin);
    const diffCover = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 10), mats.rubiconRedTowHook);
    diffCover.position.set(axleZ > 0 ? -0.14 : 0.06, WRANGLER_SPECS.wheelRadius - 0.02, axleZ + (axleZ > 0 ? 0.042 : -0.042));
    group.add(diffCover);
  }

  // 2. SEAMLESS BEVELED UPRIGHT BODY-COLOR WRANGLER WINDSHIELD SURROUND + BLACK GASKET + TWIN WIPERS!
  const wsBot = evalWranglerWindshieldPoint(0);
  const wsTop = evalWranglerWindshieldPoint(1);

  const wsGlassGeo = buildLoftedPatch(
    18,
    10,
    (u, v) => {
      const sU = u * 2 - 1;
      const wp = evalWranglerWindshieldPoint(0.065 + v * 0.835);
      return [sU * (wp.x - 0.074), wp.y, wp.z - 0.012];
    },
    { flipWinding: false },
  );
  const wsGlass = new THREE.Mesh(wsGlassGeo, mats.tintedGlass);
  wsGlass.renderOrder = 2;
  group.add(wsGlass);

  // Dark rubber windshield perimeter gasket frame recessed inside the Punk'n Orange surround
  const wsGasketGeo = buildLoftedPatch(
    18,
    10,
    (u, v) => {
      const sU = u * 2 - 1;
      const wp = evalWranglerWindshieldPoint(0.035 + v * 0.895);
      return [sU * (wp.x - 0.052), wp.y, wp.z - 0.016];
    },
    { flipWinding: false },
  );
  group.add(new THREE.Mesh(wsGasketGeo, mats.glossBlackPanel));

  // Sculpted solid flat-beveled body-color JL windshield perimeter surround (flush under black Freedom Hardtop!)
  for (const side of [-1, 1] as const) {
    // Front face of A-pillar (stops flush at v=0.985 beneath hardtop brow — ZERO bunny ears!)
    const aFaceGeo = buildLoftedPatch(
      4,
      12,
      (u, v) => {
        const wp = evalWranglerWindshieldPoint(v * 0.985);
        const x = side * (wp.x - 0.058 + u * 0.058);
        const bulge = 0.007 * Math.sin(u * Math.PI);
        return [x, wp.y, wp.z + bulge];
      },
      { flipWinding: side === -1 },
    );
    const aFace = new THREE.Mesh(aFaceGeo, paint);
    aFace.castShadow = true;
    group.add(aFace);

    // Rounded outer side cheek of A-pillar tying cleanly into cowl & hardtop!
    const aSideGeo = buildLoftedPatch(
      4,
      12,
      (u, v) => {
        const wp = evalWranglerWindshieldPoint(v * 0.985);
        const z = wp.z - u * 0.062;
        const x = side * (wp.x + 0.004 * Math.sin(u * Math.PI));
        return [x, wp.y, z];
      },
      { flipWinding: side === -1 },
    );
    group.add(new THREE.Mesh(aSideGeo, paint));
  }
  // Flush forward-facing beveled top windshield header & bottom sill rail (flipWinding: false faces +Z/+Y!)
  for (const [v0, v1] of [
    [0.905, 0.985],
    [0.0, 0.052],
  ] as const) {
    const railGeo = buildLoftedPatch(
      18,
      4,
      (u, v) => {
        const sU = u * 2 - 1;
        const wp = evalWranglerWindshieldPoint(v0 + (v1 - v0) * v);
        const bulge = 0.007 * Math.sin(v * Math.PI);
        return [sU * wp.x, wp.y, wp.z + bulge];
      },
      { flipWinding: false },
    );
    const railMesh = new THREE.Mesh(railGeo, paint);
    railMesh.castShadow = true;
    group.add(railMesh);
  }
  // Solid top header roof-return cap tying orange windshield top flush into front edge of Freedom Hardtop!
  const topCapGeo = buildLoftedPatch(
    18,
    3,
    (u, v) => {
      const sU = u * 2 - 1;
      const wp = evalWranglerWindshieldPoint(0.985);
      return [sU * wp.x, wp.y + 0.004 * Math.sin(v * Math.PI), wp.z - v * 0.065];
    },
    { flipWinding: false },
  );
  group.add(new THREE.Mesh(topCapGeo, paint));

  // Molded satin-black wiper cowl vent deck + twin articulated JL windshield wiper arms!
  const cowlDeck = new THREE.Mesh(buildBeveledBoxGeo(tubHW * 1.94, 0.058, 0.165, 0.022, 0.008), mats.satinBlackTrim);
  cowlDeck.position.set(0, yBelt + 0.004, WRANGLER_SPECS.zCowl + 0.015);
  group.add(cowlDeck);
  for (const wx of [-0.34, 0.24]) {
    const wiper = new THREE.Mesh(buildBeveledBoxGeo(0.42, 0.014, 0.016, 0.004, 0.002), mats.glossBlackPanel);
    wiper.position.set(wx, yBelt + 0.060, WRANGLER_SPECS.zCowl - 0.032);
    wiper.rotation.z = -0.06;
    group.add(wiper);
  }

  // 3. SCULPTED TEXTURED MATTE-BLACK 3-PIECE FREEDOM HARDTOP (ZERO TOP-CORNER SPIKES — SMOOTH ROUNDED CORNERS!)
  const htCornerR = 0.082; // Exact rear D-pillar corner radius shared by roof & pillars!
  const roofGeo = buildLoftedPatch(
    36,
    26,
    (u, v) => {
      const sU = u * 2 - 1;
      const absU = Math.abs(sU);
      const zMinBase = zRear + 0.006;
      const zMax = wsTop.z + 0.012;
      const zRaw = zMinBase + (zMax - zMinBase) * v;
      // Round the rear left/right corners of the hardtop roof in plan view to hug htCornerGeo flush (ZERO spikes!)
      const rearZone = Math.max(0, 1 - (zRaw - zMinBase) / htCornerR);
      const cornerInset = htCornerR * (1 - Math.sqrt(Math.max(0, 1 - rearZone * rearZone)));
      const xHalfAtZ = roofHW + 0.004 - cornerInset;
      const x = sU * xHalfAtZ;
      const edgeBevel = -0.026 * Math.pow(Math.max(0, (absU - 0.86) / 0.14), 2.0);
      const rearBevel = -0.022 * Math.pow(Math.max(0, (0.06 - v) / 0.06), 2.0);
      const crown = 0.024 * (1 - absU * absU);
      const freedomSeam = -0.005 * Math.exp(-Math.pow((zRaw - -0.14) / 0.014, 2));
      return [x, yRoof + crown + edgeBevel + rearBevel + freedomSeam, zRaw];
    },
    { flipWinding: true, uvScale: [2.4, 3.0] },
  );
  const roofMesh = new THREE.Mesh(roofGeo, mats.hardtopMatteBlack);
  roofMesh.name = 'Wrangler_Freedom_Hardtop_Roof';
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  group.add(roofMesh);

  // Molded Wrangler hardtop rain-gutter drip rails (cleanly terminating before rounded rear corners!)
  for (const side of [-1, 1] as const) {
    const railPts = [
      new THREE.Vector3(side * (roofHW + 0.008), yRoof - 0.018, wsTop.z + 0.004),
      new THREE.Vector3(side * (roofHW + 0.008), yRoof - 0.018, zRear + htCornerR + 0.02),
    ];
    group.add(new THREE.Mesh(buildTrimTube(railPts, 0.011, 14, 8), mats.hardtopMatteBlack));

    // Top & bottom hardtop cargo window horizontal rails
    const htTopGeo = buildLoftedPatch(
      12,
      2,
      (u, v) => {
        const z = (zRear + htCornerR) + (WRANGLER_SPECS.doorRearZEnd - (zRear + htCornerR)) * u;
        const frac = 0.85 + v * 0.15;
        const x = tubHW + (roofHW - tubHW) * frac;
        const y = yBelt + (yRoof - 0.014 - yBelt) * frac;
        return [side * x, y, z];
      },
      { flipWinding: side === 1 },
    );
    group.add(new THREE.Mesh(htTopGeo, mats.hardtopMatteBlack));

    const htBotGeo = buildLoftedPatch(
      12,
      2,
      (u, v) => {
        const z = (zRear + htCornerR) + (WRANGLER_SPECS.doorRearZEnd - (zRear + htCornerR)) * u;
        const frac = v * 0.13;
        const x = tubHW + (roofHW - tubHW) * frac;
        const y = yBelt + (yRoof - 0.014 - yBelt) * frac;
        return [side * x, y, z];
      },
      { flipWinding: side === 1 },
    );
    group.add(new THREE.Mesh(htBotGeo, mats.hardtopMatteBlack));

    // C-pillar & D-pillar solid hardtop posts
    for (const [z0, z1] of [
      [WRANGLER_SPECS.doorRearZEnd - 0.135, WRANGLER_SPECS.doorRearZEnd],
      [zRear + htCornerR, zRear + 0.215],
    ] as const) {
      const pillarGeo = buildLoftedPatch(
        3,
        8,
        (u, v) => {
          const z = z0 + (z1 - z0) * u;
          const x = tubHW + (roofHW - tubHW) * v;
          const y = yBelt + (yRoof - 0.014 - yBelt) * v;
          return [side * x, y, z];
        },
        { flipWinding: side === 1 },
      );
      const pm = new THREE.Mesh(pillarGeo, mats.hardtopMatteBlack);
      pm.castShadow = true;
      group.add(pm);
    }

    // Smoothly Rounded Rear Hardtop D-Pillar Corner Wrap (ties side hardtop seamlessly into rear liftgate!)
    const htCornerGeo = buildLoftedPatch(
      12,
      10,
      (u, v) => {
        const ang = u * Math.PI * 0.5;
        const hw = tubHW + (roofHW - tubHW) * v;
        const y = yBelt + (yRoof - 0.014 - yBelt) * v;
        const cr = htCornerR;
        const x = side * (hw - cr + Math.cos(ang) * cr);
        const z = (zRear + cr) - Math.sin(ang) * cr;
        return [x, y, z];
      },
      { flipWinding: side === -1 },
    );
    group.add(new THREE.Mesh(htCornerGeo, mats.hardtopMatteBlack));

    // Dark flush rubber cargo window gasket + tinted rear cargo glass
    const cargoGasketGeo = buildLoftedPatch(
      8,
      6,
      (u, v) => {
        const z = (zRear + 0.20) + (WRANGLER_SPECS.doorRearZEnd - 0.12 - (zRear + 0.20)) * u;
        const frac = 0.11 + v * 0.76;
        const x = tubHW + (roofHW - tubHW) * frac - 0.005;
        const y = yBelt + (yRoof - 0.014 - yBelt) * frac;
        return [side * x, y, z];
      },
      { flipWinding: side === 1 },
    );
    group.add(new THREE.Mesh(cargoGasketGeo, mats.glossBlackPanel));

    const cargoGlassGeo = buildLoftedPatch(
      8,
      6,
      (u, v) => {
        const z = (zRear + 0.22) + (WRANGLER_SPECS.doorRearZEnd - 0.14 - (zRear + 0.22)) * u;
        const frac = 0.135 + v * 0.71;
        const x = tubHW + (roofHW - tubHW) * frac - 0.002;
        const y = yBelt + (yRoof - 0.014 - yBelt) * frac;
        return [side * x, y, z];
      },
      { flipWinding: side === 1 },
    );
    const cg = new THREE.Mesh(cargoGlassGeo, mats.tintedGlass);
    cg.renderOrder = 2;
    group.add(cg);
  }

  // Rear Hardtop Upper Frame + Crisp Gloss-Black Ceramic Frit Border + Tinted Liftgate Glass + Top Hinges + Wiper!
  const rearFrameHalfW = (v: number) => (tubHW + (roofHW - tubHW) * v) - htCornerR;
  for (const [f0, f1] of [
    [0.86, 1.0],
    [0.0, 0.11],
  ] as const) {
    const barGeo = buildLoftedPatch(
      12,
      2,
      (u, v) => {
        const sU = u * 2 - 1;
        const frac = f0 + (f1 - f0) * v;
        return [sU * rearFrameHalfW(frac), yBelt + (yRoof - 0.014 - yBelt) * frac, zRear];
      },
      { flipWinding: true },
    );
    group.add(new THREE.Mesh(barGeo, mats.hardtopMatteBlack));
  }
  for (const side of [-1, 1] as const) {
    const sideBarGeo = buildLoftedPatch(
      2,
      6,
      (u, v) => {
        const hw = rearFrameHalfW(v);
        const x = side * (hw - 0.095 + u * 0.095);
        const y = yBelt + (yRoof - 0.014 - yBelt) * v;
        return [x, y, zRear];
      },
      { flipWinding: side === 1 },
    );
    group.add(new THREE.Mesh(sideBarGeo, mats.hardtopMatteBlack));

    // Sleek exposed top liftgate glass hinge brackets on upper hardtop header!
    const topHinge = new THREE.Mesh(buildBeveledBoxGeo(0.056, 0.036, 0.024, 0.008, 0.004), mats.glossBlackPanel);
    topHinge.position.set(side * 0.44, yRoof - 0.068, zRear - 0.012);
    group.add(topHinge);
  }
  // Gloss-black ceramic glass frit surround + recessed tinted rear liftgate glass
  const rearFritGeo = buildLoftedPatch(
    12,
    8,
    (u, v) => {
      const sU = u * 2 - 1;
      const frac = 0.09 + v * 0.80;
      const hw = rearFrameHalfW(frac) - 0.072;
      return [sU * hw, yBelt + (yRoof - 0.014 - yBelt) * frac, zRear + 0.006];
    },
    { flipWinding: true },
  );
  group.add(new THREE.Mesh(rearFritGeo, mats.glossBlackPanel));

  const rearGlassGeo = buildLoftedPatch(
    12,
    8,
    (u, v) => {
      const sU = u * 2 - 1;
      const frac = 0.13 + v * 0.72;
      const hw = rearFrameHalfW(frac) - 0.112;
      return [sU * hw, yBelt + (yRoof - 0.014 - yBelt) * frac, zRear + 0.002];
    },
    { flipWinding: true },
  );
  const rearGlass = new THREE.Mesh(rearGlassGeo, mats.tintedGlass);
  rearGlass.renderOrder = 2;
  group.add(rearGlass);

  // Rear liftgate window wiper arm + pivot cap
  const rearWiperPivot = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.019, 0.020, 12), mats.glossBlackPanel);
  rearWiperPivot.rotation.x = Math.PI * 0.5;
  rearWiperPivot.position.set(0.32, yBelt + 0.105, zRear - 0.010);
  group.add(rearWiperPivot);
  const rearWiperBlade = new THREE.Mesh(buildBeveledBoxGeo(0.29, 0.013, 0.013, 0.004, 0.002), mats.glossBlackPanel);
  rearWiperBlade.position.set(0.18, yBelt + 0.110, zRear - 0.014);
  group.add(rearWiperBlade);

  // 4. SCULPTED MODERN JL BODY-COLOR REAR TUB + HINGED SWING-GATE + SHUTLINES + CLEAN CYLINDRICAL SPARE HUB!
  // Left & Right solid sculpted rear quarter cheeks flanking the center swing-gate!
  const gateHalfW = 0.575;
  const tubRearSpanHW = tubHW - rearCornerR;
  for (const side of [-1, 1] as const) {
    const cheekW = Math.max(0.04, tubRearSpanHW - gateHalfW + 0.012);
    const cheek = new THREE.Mesh(buildBeveledBoxGeo(cheekW, yBelt - 0.43, 0.068, 0.014, 0.006), paint);
    cheek.position.set(side * (gateHalfW + cheekW * 0.5), (yBelt + 0.43) * 0.5, zRear + 0.032);
    cheek.castShadow = true;
    cheek.receiveShadow = true;
    group.add(cheek);

    // Crisp recessed dark vertical swing-gate shutline seam separating quarter cheek from hinged tailgate!
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.012, yBelt - 0.44, 0.020), mats.interiorDark);
    seam.position.set(side * gateHalfW, (yBelt + 0.44) * 0.5, zRear + 0.004);
    group.add(seam);
  }

  // Sculpted center hinged rear swing-gate panel with beveled perimeter & upper weatherstrip lip!
  const tailgate = new THREE.Mesh(
    buildBeveledBoxGeo(gateHalfW * 2.0 - 0.012, yBelt - 0.44, 0.068, 0.018, 0.008),
    paint,
  );
  tailgate.position.set(0, (yBelt + 0.44) * 0.5, zRear + 0.030);
  tailgate.castShadow = true;
  tailgate.receiveShadow = true;
  group.add(tailgate);

  // Crisp matte-black upper tailgate beltline weatherstrip seal bar under liftgate glass
  const gateCap = new THREE.Mesh(buildBeveledBoxGeo(tubRearSpanHW * 2.0, 0.022, 0.032, 0.008, 0.004), mats.satinBlackTrim);
  gateCap.position.set(0, yBelt - 0.006, zRear + 0.006);
  group.add(gateCap);

  // Heavy-duty contoured cast-aluminum matte-black exposed swing-gate hinges on right side (-X) with Torx bolts!
  const rearBoltGeo = new THREE.CylinderGeometry(0.005, 0.005, 0.012, 6);
  rearBoltGeo.rotateX(Math.PI * 0.5);
  for (const hy of [0.66, 0.99]) {
    const gHinge = new THREE.Mesh(buildBeveledBoxGeo(0.165, 0.048, 0.028, 0.012, 0.005), mats.satinBlackTrim);
    gHinge.position.set(-0.56, hy, zRear - 0.012);
    group.add(gHinge);
    const gPin = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.058, 14), mats.hardtopMatteBlack);
    gPin.position.set(-0.625, hy, zRear - 0.016);
    group.add(gPin);
    for (const bx of [-0.525, -0.575]) {
      const rb = new THREE.Mesh(rearBoltGeo, mats.wheelRimLip);
      rb.position.set(bx, hy, zRear - 0.026);
      group.add(rb);
    }
  }
  // Contoured recessed left-side JL swing-gate grab handle + thumb button (clean orange panel below — NO slapped plate!)
  const gateHandleBase = new THREE.Mesh(buildBeveledBoxGeo(0.155, 0.048, 0.024, 0.012, 0.005), mats.hardtopMatteBlack);
  gateHandleBase.position.set(0.495, 0.90, zRear - 0.010);
  group.add(gateHandleBase);
  const gateGrab = new THREE.Mesh(buildBeveledBoxGeo(0.112, 0.024, 0.020, 0.006, 0.004), mats.satinBlackTrim);
  gateGrab.position.set(0.485, 0.90, zRear - 0.024);
  group.add(gateGrab);

  // FULL-SIZE 33" KNOBBY ALL-TERRAIN SPARE TIRE + 17" 20-BOLT BEADLOCK WHEEL + CLEAN CYLINDRICAL HUB & CAMERA!
  // Clean compact cylindrical cast-aluminum mounting hub tucked neatly behind the wheel spokes (NO ugly square block!)
  const spareDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.128, 0.14, 24), mats.satinBlackTrim);
  spareDrum.rotation.x = Math.PI * 0.5;
  spareDrum.position.set(0, 1.02, zRear - 0.068);
  group.add(spareDrum);

  const spareWheel = buildSingleWheel(
    {
      id: 'Wrangler_Tailgate_Spare_Tire',
      x: 0,
      y: 0,
      z: 0,
      radius: WRANGLER_SPECS.wheelRadius,
      width: WRANGLER_SPECS.tireWidth,
      rimRadius: WRANGLER_SPECS.rimRadius,
      side: 1,
      isRear: true,
    },
    mats,
    undefined,
    'wranglerBeadlock',
    false,
  );
  // Rotate +X outward wheel face to face straight rearward (-Z)!
  spareWheel.rotation.y = Math.PI * 0.5;
  spareWheel.position.set(0, 1.02, zRear - WRANGLER_SPECS.tireWidth * 0.5 - 0.052);
  group.add(spareWheel);

  // Iconic JL Wrangler Sleek Conical Rear-View Backup Camera Shroud projecting cleanly through the spare center hub!
  const camTube = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.042, 0.145, 20), mats.hardtopMatteBlack);
  camTube.rotation.x = Math.PI * 0.5;
  camTube.position.set(0, 1.02, zRear - WRANGLER_SPECS.tireWidth * 0.65 - 0.088);
  group.add(camTube);
  const camRing = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.0035, 8, 20), mats.satinWheelAlloy);
  camRing.position.set(0, 1.02, zRear - WRANGLER_SPECS.tireWidth * 0.65 - 0.160);
  group.add(camRing);
  const camLens = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.012, 16), mats.glossBlackPanel);
  camLens.rotation.x = Math.PI * 0.5;
  camLens.position.set(0, 1.02, zRear - WRANGLER_SPECS.tireWidth * 0.65 - 0.162);
  group.add(camLens);

  // Iconic JL Wrangler High-Mount 3rd Brake Light Stalk perched cleanly over the 33" Spare Tire!
  const chmslStalk = new THREE.Mesh(buildBeveledBoxGeo(0.048, 0.21, 0.046, 0.012, 0.005), mats.hardtopMatteBlack);
  chmslStalk.position.set(0, 1.43, zRear - 0.135);
  group.add(chmslStalk);
  const chmslHousing = new THREE.Mesh(buildBeveledBoxGeo(0.205, 0.040, 0.044, 0.012, 0.006), mats.hardtopMatteBlack);
  chmslHousing.position.set(0, 1.518, zRear - 0.155);
  group.add(chmslHousing);
  const chmslLed = new THREE.Mesh(buildBeveledBoxGeo(0.158, 0.016, 0.014, 0.006, 0.002), mats.taillightLed);
  chmslLed.position.set(0, 1.518, zRear - 0.178);
  taillightsGroup.add(chmslLed);

  // 5. SCULPTED WRAPAROUND MODERN JL RUBICON STEEL REAR BUMPER (STEPPED SPARE CUTOUT + RECESSED LICENSE PLATE!)
  // Custom rear-elevation beveled steel bumper shape: stepped center spare-tire cutout + chamfered lower approach corners!
  const rearBumperShape = new THREE.Shape();
  rearBumperShape.moveTo(-0.82, -0.092);
  rearBumperShape.lineTo(0.82, -0.092);
  rearBumperShape.lineTo(0.915, -0.036);
  rearBumperShape.lineTo(0.915, 0.072);
  rearBumperShape.quadraticCurveTo(0.915, 0.094, 0.885, 0.094);
  rearBumperShape.lineTo(0.32, 0.094);
  // Iconic JL Wrangler stepped recessed center cutout nesting beneath the massive 33" spare tire!
  rearBumperShape.quadraticCurveTo(0.25, 0.094, 0.21, 0.056);
  rearBumperShape.lineTo(-0.21, 0.056);
  rearBumperShape.quadraticCurveTo(-0.25, 0.094, -0.32, 0.094);
  rearBumperShape.lineTo(-0.885, 0.094);
  rearBumperShape.quadraticCurveTo(-0.915, 0.094, -0.915, 0.072);
  rearBumperShape.lineTo(-0.915, -0.036);
  rearBumperShape.closePath();

  const rearBumper = new THREE.Mesh(buildBeveledShapeGeo(rearBumperShape, 0.22, 0.016), mats.hardtopMatteBlack);
  rearBumper.position.set(0, 0.452, WRANGLER_SPECS.zBumperRear + 0.105);
  rearBumper.castShadow = true;
  rearBumper.receiveShadow = true;
  group.add(rearBumper);

  // Wraparound angled steel bumper side return end-caps meeting the curved rear fender flare tails seamlessly!
  for (const side of [-1, 1] as const) {
    const sideEndCap = new THREE.Mesh(buildBeveledBoxGeo(0.145, 0.165, 0.245, 0.028, 0.014), mats.hardtopMatteBlack);
    sideEndCap.position.set(side * 0.862, 0.460, WRANGLER_SPECS.zBumperRear + 0.195);
    sideEndCap.castShadow = true;
    group.add(sideEndCap);

    // Slim recessed red rear bumper safety reflector bars on outer left & right cheeks!
    const reflBezel = new THREE.Mesh(buildBeveledBoxGeo(0.145, 0.028, 0.016, 0.008, 0.003), mats.glossBlackPanel);
    reflBezel.position.set(side * 0.72, 0.432, WRANGLER_SPECS.zBumperRear - 0.002);
    group.add(reflBezel);
    const reflLens = new THREE.Mesh(buildBeveledBoxGeo(0.125, 0.015, 0.014, 0.005, 0.002), mats.redMarker);
    reflLens.position.set(side * 0.72, 0.432, WRANGLER_SPECS.zBumperRear - 0.008);
    group.add(reflLens);
  }

  // AUTHENTIC JL WRANGLER RECESSED LEFT-SIDE BUMPER LICENSE PLATE POCKET + TOP LAMP HOOD!
  const platePocket = new THREE.Mesh(buildBeveledBoxGeo(0.275, 0.138, 0.024, 0.012, 0.005), mats.satinBlackTrim);
  platePocket.position.set(0.46, 0.460, WRANGLER_SPECS.zBumperRear + 0.002);
  group.add(platePocket);
  const plateFace = new THREE.Mesh(buildBeveledBoxGeo(0.242, 0.110, 0.010, 0.006, 0.002), mats.chromeTrim);
  plateFace.position.set(0.46, 0.460, WRANGLER_SPECS.zBumperRear - 0.009);
  group.add(plateFace);
  const plateLightHood = new THREE.Mesh(buildBeveledBoxGeo(0.075, 0.018, 0.026, 0.006, 0.003), mats.glossBlackPanel);
  plateLightHood.position.set(0.46, 0.526, WRANGLER_SPECS.zBumperRear - 0.008);
  group.add(plateLightHood);

  // Center 2-inch Class-II trailer hitch receiver box
  const hitchBox = new THREE.Mesh(buildBeveledBoxGeo(0.088, 0.088, 0.085, 0.010, 0.004), mats.satinBlackTrim);
  hitchBox.position.set(0, 0.372, WRANGLER_SPECS.zBumperRear + 0.025);
  group.add(hitchBox);
  const hitchHole = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.054, 0.090), mats.interiorDark);
  hitchHole.position.set(0, 0.372, WRANGLER_SPECS.zBumperRear + 0.020);
  group.add(hitchHole);

  // Rear Rubicon Red Forged Recovery Tow Hook (mounted cleanly on left lower bumper pocket!)
  const rHookPts = [
    new THREE.Vector3(0.68, 0.382, WRANGLER_SPECS.zBumperRear + 0.08),
    new THREE.Vector3(0.68, 0.382, WRANGLER_SPECS.zBumperRear - 0.024),
    new THREE.Vector3(0.62, 0.382, WRANGLER_SPECS.zBumperRear - 0.032),
    new THREE.Vector3(0.62, 0.382, WRANGLER_SPECS.zBumperRear + 0.06),
  ];
  group.add(new THREE.Mesh(buildTrimTube(rHookPts, 0.018, 18, 10), mats.rubiconRedTowHook));

  // Tucked off-road round stainless exhaust tip neatly under right/left rear frame rail
  const exPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.14, 20), mats.exhaustChrome);
  exPipe.rotation.x = Math.PI * 0.5;
  exPipe.position.set(0.48, 0.335, WRANGLER_SPECS.zBumperRear + 0.11);
  group.add(exPipe);

  // 6. SEPARATE PART: ICONIC MODERN JL WRANGLER TAPERED PINCHED-HOURGLASS OUTBOARD LED TAILLIGHTS!
  const tlBaseCollarGeo = buildBeveledBoxGeo(0.148, 0.278, 0.062, 0.030, 0.014);
  const tlOuterPodGeo = buildBeveledBoxGeo(0.128, 0.256, 0.096, 0.028, 0.016);
  const tlHourglassGeo = createHourglassFrameGeo(0.104, 0.222, 0.014, 0.020, 0.018);

  for (const side of [-1, 1] as const) {
    const tlGroup = new THREE.Group();
    tlGroup.name = `Wrangler_Boxy_LED_Taillight_${side === 1 ? 'L' : 'R'}`;
    const tx = side * (tubHW - 0.026);
    const ty = 0.855;
    const tz = zRear - 0.028;
    tlGroup.position.set(tx, ty, tz);
    tlGroup.rotation.y = side * -0.06; // Hugs the rounded rear quarter corner contour naturally!

    // Tapered matte-black mounting collar hugging the rounded rear tub corner flush!
    const collar = new THREE.Mesh(tlBaseCollarGeo, mats.hardtopMatteBlack);
    collar.position.set(0, 0, 0.022);
    collar.castShadow = true;
    tlGroup.add(collar);

    // Sculpted chamfered dark-smoked JL outboard taillight pod housing
    const housing = new THREE.Mesh(tlOuterPodGeo, mats.glossBlackPanel);
    housing.position.set(0, 0, -0.016);
    housing.castShadow = true;
    tlGroup.add(housing);

    // SIGNATURE MODERN JL WRANGLER PINCHED-WAIST HOURGLASS / C-CLAMP RUBY-RED LED LIGHT GUIDE!
    const ledHourglass = new THREE.Mesh(tlHourglassGeo, mats.taillightLed);
    ledHourglass.position.set(0, 0, -0.060);
    tlGroup.add(ledHourglass);

    // Deep glossy-black smoked inner optical lens cavity + crisp horizontal white LED reverse bar in center pinch!
    const innerCavity = new THREE.Mesh(buildBeveledBoxGeo(0.056, 0.165, 0.010, 0.010, 0.002), mats.interiorDark);
    innerCavity.position.set(0, 0, -0.058);
    tlGroup.add(innerCavity);

    const revBar = new THREE.Mesh(buildBeveledBoxGeo(0.044, 0.032, 0.014, 0.007, 0.002), mats.headlightLed);
    revBar.position.set(0, 0, -0.062);
    tlGroup.add(revBar);

    // Outer wraparound side red LED marker fin + subtle blind-spot radar contour on outboard flank!
    const sideFin = new THREE.Mesh(buildBeveledBoxGeo(0.022, 0.175, 0.062, 0.008, 0.005), mats.hardtopMatteBlack);
    sideFin.position.set(side * 0.062, 0, 0.002);
    tlGroup.add(sideFin);
    const sideLens = new THREE.Mesh(buildBeveledBoxGeo(0.014, 0.135, 0.028, 0.005, 0.002), mats.redMarker);
    sideLens.position.set(side * 0.068, 0, -0.018);
    tlGroup.add(sideLens);

    taillightsGroup.add(tlGroup);

    glowAnchors.push([tx, ty, tz - 0.14]);
    haloPositions.push([tx, ty, tz - 0.072]);
  }

  // 7. Interior Off-Road Sport Roll Cage (Body-Color Accented JL Cage!), Cabin Tub, & Engine Bay
  const floorpan = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.09, 3.82), mats.interiorDark);
  floorpan.position.set(0, yRocker + 0.02, -0.02);
  group.add(floorpan);

  const dash = new THREE.Mesh(buildBeveledBoxGeo(1.44, 0.30, 0.42, 0.030, 0.012), mats.leatherCharcoal);
  dash.position.set(0, 1.02, 0.62);
  group.add(dash);

  for (const rowZ of [0.02, -0.78]) {
    for (const side of [-1, 1] as const) {
      const seat = new THREE.Mesh(buildBeveledBoxGeo(0.46, 0.72, 0.42, 0.055, 0.016), mats.leatherCharcoal);
      seat.position.set(side * 0.36, 0.88, rowZ);
      group.add(seat);
    }
  }

  // Iconic JL Wrangler Interior Body-Color-Painted Tubular Sport Roll Cage visible through windows!
  for (const side of [-1, 1] as const) {
    const cagePts = [
      new THREE.Vector3(side * 0.66, yRoof - 0.10, wsTop.z - 0.08),
      new THREE.Vector3(side * 0.66, yRoof - 0.08, -1.06),
      new THREE.Vector3(side * 0.66, yBelt + 0.04, -1.84),
    ];
    group.add(new THREE.Mesh(buildTrimTube(cagePts, 0.032, 18, 8), paint));
  }
  const soundBar = new THREE.Mesh(buildBeveledBoxGeo(1.30, 0.075, 0.16, 0.020, 0.008), mats.satinBlackTrim);
  soundBar.position.set(0, yRoof - 0.09, -0.18);
  group.add(soundBar);

  // Off-Road V8/Rubicon Engine Bay under Hood_Engine_Roof
  const bayPan = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.14, 1.08), mats.interiorDark);
  bayPan.position.set(0, 0.70, 1.50);
  group.add(bayPan);
  const engineBlock = new THREE.Mesh(buildBeveledBoxGeo(0.56, 0.22, 0.72, 0.024, 0.010), mats.satinBlackTrim);
  engineBlock.position.set(0, 0.88, 1.50);
  group.add(engineBlock);
  const redPlenum = new THREE.Mesh(buildBeveledBoxGeo(0.32, 0.034, 0.48, 0.014, 0.005), mats.rubiconRedTowHook);
  redPlenum.position.set(0, 1.00, 1.50);
  group.add(redPlenum);

  return { tubGroup: group, taillightsGroup, glowAnchors, haloPositions };
}

/**
 * Builds the complete Showroom-Sculpted 8-Part JL Jeep Wrangler Rubicon 392 / Xtreme Recon 4x4:
 *   1. Car_Body_Main (beveled Punk'n Orange body tub with continuous JL beltline crease & rounded rear corners,
 *      sculpted 2024 7-slot keystone grille, 2-tier high-clearance matte-black fender flares, 3-piece steel bumper +
 *      tubular bull-bar hoop + red tow hooks + ribbed aluminum skid plate, 3-piece Freedom Hardtop with body-color
 *      interior roll cage, bolted black fuel door, Dana 44 axles + red FOX shocks, 33" knobby all-terrain tires +
 *      17" 20-bolt beadlock wheels + full-size tailgate spare with center backup camera)
 *   2. Hood_Engine_Roof (sculpted Rubicon 392 power-dome scoop hood with dual louver vents & 2-piece external latches)
 *   3. Headlights_Assembly (countersunk 9" round JL LED halo headlamps, bumper fogs, & fender flare LED DRL/turn bars)
 *   4. Taillights_Assembly (chamfered outboard JL hourglass LED taillights + high-mount 3rd brake light)
 *   5-8. 4 separate hinged sculpted JL doors with beltline crease, 2-piece Torx external hinges, & beveled trail mirrors
 */
export function buildWranglerVehicle(mats: CarMaterials): BuiltVehicleAssembly {
  const root = new THREE.Group();
  root.name = 'Apex_Wrangler_Rubicon_8Parts';

  const bodyMain = new THREE.Group();
  bodyMain.name = 'Car_Body_Main';

  const front = buildWranglerFront(mats);
  const tub = buildWranglerTubAndHardtop(mats);
  bodyMain.add(front.frontGroup);
  bodyMain.add(tub.tubGroup);

  // Massive 33" Knobby All-Terrain Off-Road Tires + 17" 20-Bolt Rubicon Xtreme Recon Beadlock Alloys!
  bodyMain.add(buildAllWheels(mats, WRANGLER_WHEEL_SPECS, mats.rubiconRedTowHook, 'wranglerBeadlock'));

  const hoodAssembly = buildWranglerHood(mats);

  const doorsMap = {} as Record<DoorId, THREE.Group>;
  const doorsList: THREE.Group[] = [];
  for (const spec of WRANGLER_DOOR_SPECS) {
    const door = buildWranglerSingleDoor(spec, mats);
    doorsMap[spec.id] = door;
    doorsList.push(door);
  }

  root.add(bodyMain);
  root.add(hoodAssembly);
  root.add(front.headlightsGroup);
  root.add(tub.taillightsGroup);
  for (const d of doorsList) {
    root.add(d);
  }

  return {
    id: 'wrangler',
    meta: VEHICLE_CATALOG.wrangler,
    root,
    bodyMain,
    hoodAssembly,
    headlightsAssembly: front.headlightsGroup,
    taillightsAssembly: tub.taillightsGroup,
    doorsMap,
    doorsList,
    doorSpecs: WRANGLER_DOOR_SPECS,
    hoodHinge: WRANGLER_HOOD_HINGE,
    hoodMaxOpenRad: -0.72,
    headlightBeamAnchors: front.beamAnchors,
    headlightHaloPositions: front.haloPositions,
    taillightGlowAnchors: tub.glowAnchors,
    taillightHaloPositions: tub.haloPositions,
    taillightHaloSize: [0.46, 0.52],
  };
}
