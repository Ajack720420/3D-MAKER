import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHARGER_DOOR_SPECS,
  CHARGER_SPECS,
  CHARGER_WHEEL_SPECS,
  chargerYToBodyV,
  evalChargerBeltY,
  evalChargerBodySidePoint,
  evalChargerFrontHorseshoe,
  evalChargerGreenhouseSidePoint,
  evalChargerRearHorseshoe,
  evalChargerWidebodyFlare,
} from './chargerDimensions';

test('charger has 4 symmetrical sedan doors clearing both wheel arches', () => {
  assert.equal(CHARGER_DOOR_SPECS.length, 4);
  const frontRearmostArchZ = CHARGER_SPECS.frontAxleZ - CHARGER_SPECS.frontArchRadius;
  const rearFrontmostArchZ = CHARGER_SPECS.rearAxleZ + CHARGER_SPECS.rearArchRadius;

  for (const door of CHARGER_DOOR_SPECS) {
    assert.ok(door.zFront < frontRearmostArchZ - 0.04, `${door.id} must clear front arch`);
    assert.ok(door.zRear > rearFrontmostArchZ + 0.04, `${door.id} must clear rear arch`);
  }
});

test('charger has an authentic muscular front fender clearance and balanced aerodynamic nose sweep', () => {
  const centerNose = evalChargerFrontHorseshoe(0, 0.65);
  const grilleCorner = evalChargerFrontHorseshoe(0.35, 0.65);
  // Sleek Charger mail-slot grille sweeps gently back across the front face (5-12cm across 1m width)
  const grilleSweep = centerNose.z - grilleCorner.z;
  assert.ok(
    grilleSweep > 0.05 && grilleSweep < 0.12,
    `Expected sleek Charger center-to-grille sweep in (0.05, 0.12)m, got ${grilleSweep.toFixed(3)}m`,
  );

  // Outer headlight corner wraps aerodynamically around the front fender (24-38cm behind nose tip)
  const headlightWing = evalChargerFrontHorseshoe(0.74, 0.65);
  const wrapSweep = centerNose.z - headlightWing.z;
  assert.ok(
    wrapSweep > 0.24 && wrapSweep < 0.38,
    `Expected aerodynamic Charger wrap-around headlight sweep in (0.24, 0.38)m, got ${wrapSweep.toFixed(3)}m`,
  );

  // Muscular Charger front brow must stay ABOVE front tire top (2 * frontWheelRadius = 0.72m)
  const frontBrowY = evalChargerBeltY(CHARGER_SPECS.zFront);
  const frontTireTopY = CHARGER_SPECS.frontWheelRadius * 2;
  assert.ok(
    frontBrowY > frontTireTopY + 0.02,
    `Charger front nose brow (${frontBrowY.toFixed(3)}m) must clear above front tire top (${frontTireTopY.toFixed(3)}m)`,
  );

  // Clean athletic forward stance (rear deck shoulder taller than front nose brow by 16-25cm)
  const rearDeckY = evalChargerBeltY(-2.0);
  const rake = rearDeckY - frontBrowY;
  assert.ok(
    rake > 0.16 && rake < 0.25,
    `Expected athletic Charger wedge rake in (0.16, 0.25)m, got ${rake.toFixed(3)}m`,
  );
});

test('charger deep wedge door scallop indents mid-door cleanly while widebody flares bulge over axles', () => {
  const midDoor = evalChargerBodySidePoint(0.25, 0.45);
  const upperDoor = evalChargerBodySidePoint(0.25, 0.72);
  assert.ok(midDoor.x < upperDoor.x - 0.03, 'Deep wedge scalloped Charger door cove must indent sharply');

  const frontFlare = evalChargerWidebodyFlare(CHARGER_SPECS.frontAxleZ, 0.56);
  const rearFlare = evalChargerWidebodyFlare(CHARGER_SPECS.rearAxleZ, 0.60);
  assert.ok(frontFlare > 0.06, 'Charger front widebody flare should protrude > 6cm');
  assert.ok(rearFlare > 0.075, 'Charger rear widebody flare should protrude > 7.5cm');
});

test('charger yToBodyV is an exact inverse of evalChargerBodySidePoint height', () => {
  for (const z of [-1.7, -1.3, 1.3, 1.7]) {
    for (const v of [0.15, 0.5, 0.85, 0.96]) {
      const pt = evalChargerBodySidePoint(z, v);
      const vBack = chargerYToBodyV(z, pt.y);
      assert.ok(
        Math.abs(vBack - v) < 1e-4,
        `chargerYToBodyV mismatch at z=${z}, v=${v}: got ${vBack}`,
      );
    }
  }
});

test('charger front and rear horseshoe wraps stitch seamlessly to fenders and wheels touch y=0', () => {
  for (const v of [0.05, 0.5, 0.95]) {
    const fSide = evalChargerBodySidePoint(CHARGER_SPECS.zFrontWrap, v);
    const fWrap = evalChargerFrontHorseshoe(1.0, v, CHARGER_SPECS.zFrontWrap);
    assert.ok(Math.abs(fSide.x - fWrap.x) < 1e-4);
    assert.ok(Math.abs(fSide.y - fWrap.y) < 1e-4);

    const rSide = evalChargerBodySidePoint(CHARGER_SPECS.zRearWrap, v);
    const rWrap = evalChargerRearHorseshoe(1.0, v, CHARGER_SPECS.zRearWrap);
    assert.ok(Math.abs(rSide.x - rWrap.x) < 1e-4);
    assert.ok(Math.abs(rSide.y - rWrap.y) < 1e-4);
  }

  for (const wheel of CHARGER_WHEEL_SPECS) {
    assert.ok(Math.abs(wheel.y - wheel.radius) < 1e-6, `${wheel.id} must touch y=0`);
  }

  const belt = evalChargerGreenhouseSidePoint(-0.2, 0);
  const roof = evalChargerGreenhouseSidePoint(-0.2, 1);
  assert.ok(roof.x < belt.x - 0.20, 'Charger greenhouse should taper cleanly upward');
});
