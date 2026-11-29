import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DURANGO_DOOR_SPECS,
  DURANGO_SPECS,
  DURANGO_WHEEL_SPECS,
  durangoYToBodyV,
  evalDurangoBeltY,
  evalDurangoBodySidePoint,
  evalDurangoFenderFlare,
  evalDurangoFrontHorseshoe,
  evalDurangoGreenhouseSidePoint,
  evalDurangoRearHorseshoe,
  evalDurangoRoofCenterY,
} from './durangoDimensions';
import { evalChargerRoofCenterY } from './chargerDimensions';

test('durango has true commanding 2-box SUV height, ground clearance, and full 3rd-row roofline', () => {
  const peakRoof = evalDurangoRoofCenterY(-0.42);
  const chargerPeakRoof = evalChargerRoofCenterY(-0.5);
  assert.ok(peakRoof > 1.65, `Expected commanding Durango SUV roof > 1.65m, got ${peakRoof.toFixed(3)}m`);
  assert.ok(
    peakRoof > chargerPeakRoof + 0.30,
    `Durango SUV roof (${peakRoof.toFixed(3)}m) should be > 30cm taller than Charger sedan (${chargerPeakRoof.toFixed(3)}m)`,
  );

  // Modern sculpted 2-box SUV roofline arches smoothly without dipping before windshield header
  const rearRoofHeader = evalDurangoRoofCenterY(-1.98);
  assert.ok(rearRoofHeader > 1.56, `Expected high 2-box SUV rear header > 1.56m, got ${rearRoofHeader.toFixed(3)}m`);
  assert.ok(
    evalDurangoRoofCenterY(-0.10) >= evalDurangoRoofCenterY(0.06),
    'Durango roofline should arch smoothly without dipping before windshield header',
  );

  // Generous SUV ground clearance & muscular front brow clearing big 0.81m SUV tires
  assert.ok(DURANGO_SPECS.rockerY > 0.20, 'Durango SUV rocker ground clearance must exceed 20cm');
  const frontBrowY = evalDurangoBeltY(DURANGO_SPECS.zFront);
  const frontTireTop = DURANGO_SPECS.frontWheelRadius * 2;
  assert.ok(
    frontBrowY > frontTireTop + 0.08,
    `Durango front nose brow (${frontBrowY.toFixed(3)}m) must clear cleanly above big SUV tire top (${frontTireTop.toFixed(3)}m)`,
  );
});

test('durango has 4 symmetrical SUV doors clearing both big wheel arches', () => {
  assert.equal(DURANGO_DOOR_SPECS.length, 4);
  const frontArchRearZ = DURANGO_SPECS.frontAxleZ - DURANGO_SPECS.frontArchRadius;
  const rearArchFrontZ = DURANGO_SPECS.rearAxleZ + DURANGO_SPECS.rearArchRadius;

  for (const door of DURANGO_DOOR_SPECS) {
    assert.ok(door.zFront < frontArchRearZ - 0.04, `${door.id} must clear front SUV arch`);
    assert.ok(door.zRear > rearArchFrontZ + 0.04, `${door.id} must clear rear SUV arch`);
  }
});

test('durango yToBodyV is an exact inverse of evalDurangoBodySidePoint height', () => {
  for (const z of [-1.7, -1.3, 1.3, 1.7]) {
    for (const v of [0.15, 0.5, 0.86, 0.96]) {
      const pt = evalDurangoBodySidePoint(z, v);
      const vBack = durangoYToBodyV(z, pt.y);
      assert.ok(
        Math.abs(vBack - v) < 1e-4,
        `durangoYToBodyV mismatch at z=${z}, v=${v}: got ${vBack}`,
      );
    }
  }
});

test('durango front and rear wraps stitch seamlessly with G1 flare decay and wheels sit on y=0', () => {
  // Flares decay strictly to 0 at wrap joins (zero vertical crease)
  assert.equal(evalDurangoFenderFlare(DURANGO_SPECS.zFrontWrap, 0.55), 0);
  assert.equal(evalDurangoFenderFlare(DURANGO_SPECS.zRearWrap, 0.55), 0);

  for (const v of [0.05, 0.5, 0.95]) {
    const fSide = evalDurangoBodySidePoint(DURANGO_SPECS.zFrontWrap, v);
    const fWrap = evalDurangoFrontHorseshoe(1.0, v, DURANGO_SPECS.zFrontWrap);
    assert.ok(Math.abs(fSide.x - fWrap.x) < 1e-4);
    assert.ok(Math.abs(fSide.y - fWrap.y) < 1e-4);

    const rSide = evalDurangoBodySidePoint(DURANGO_SPECS.zRearWrap, v);
    const rWrap = evalDurangoRearHorseshoe(1.0, v, DURANGO_SPECS.zRearWrap);
    assert.ok(Math.abs(rSide.x - rWrap.x) < 1e-4);
    assert.ok(Math.abs(rSide.y - rWrap.y) < 1e-4);
  }

  for (const wheel of DURANGO_WHEEL_SPECS) {
    assert.ok(Math.abs(wheel.y - wheel.radius) < 1e-6, `${wheel.id} must touch y=0`);
  }

  const belt = evalDurangoGreenhouseSidePoint(-0.4, 0);
  const roof = evalDurangoGreenhouseSidePoint(-0.4, 1);
  assert.ok(roof.x < belt.x - 0.12, 'Durango SUV greenhouse should taper cleanly upward');
});
