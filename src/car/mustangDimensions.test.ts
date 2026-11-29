import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MUSTANG_DOOR_SPECS,
  MUSTANG_SPECS,
  MUSTANG_WHEEL_SPECS,
  evalMustangBaseHalfWidth,
  evalMustangBeltY,
  evalMustangBodySidePoint,
  evalMustangFenderFlare,
  evalMustangFrontHorseshoe,
  evalMustangFrontNoseZ,
  evalMustangGreenhouseSidePoint,
  evalMustangRearHorseshoe,
  evalMustangRearTailZ,
  evalMustangRoofCenterY,
  mustangYToBodyV,
} from './mustangDimensions';

test('mustang has low fastback coupe stance, shark-nose forward lean, and concave S650 tail pinch', () => {
  const peakRoof = evalMustangRoofCenterY(-0.24);
  assert.ok(peakRoof > 1.30 && peakRoof < 1.37, `Expected low Mustang fastback roof ~1.335m, got ${peakRoof.toFixed(3)}m`);

  // Fastback roof sweeps continuously down to rear deck at z = -2.08
  const fastbackTailY = evalMustangRoofCenterY(-2.08);
  assert.ok(fastbackTailY < 1.03, `Expected fastback roof touchdown < 1.03m, got ${fastbackTailY.toFixed(3)}m`);

  // Signature S650 forward-leaning shark-nose brow protrudes ahead of lower chin recess
  assert.ok(
    evalMustangFrontNoseZ(0.78) > evalMustangFrontNoseZ(0.28) + 0.04,
    'Mustang upper shark-nose brow should lean forward ahead of chin recess',
  );

  // Signature S650 concave rear tail panel indents inward at the taillight midline
  assert.ok(
    evalMustangRearTailZ(0.68) > evalMustangRearTailZ(0.34) + 0.05,
    'Mustang S650 rear fascia should pinch inward concavely at the tri-bar taillight belt',
  );

  // Muscular coke-bottle rear haunches noticeably wider than cinched door waist
  assert.ok(
    evalMustangBaseHalfWidth(-1.36) > evalMustangBaseHalfWidth(-0.15) + 0.05,
    'Mustang rear haunches must flare wider than door waist',
  );

  // Front fender clears front tire cleanly
  const frontTireTop = MUSTANG_SPECS.frontWheelRadius * 2;
  assert.ok(evalMustangBeltY(MUSTANG_SPECS.zFront) > frontTireTop + 0.08);
});

test('mustang has 4 symmetrical doors clearing both front and rear wheel arches', () => {
  assert.equal(MUSTANG_DOOR_SPECS.length, 4);
  const frontArchRearZ = MUSTANG_SPECS.frontAxleZ - MUSTANG_SPECS.frontArchRadius;
  const rearArchFrontZ = MUSTANG_SPECS.rearAxleZ + MUSTANG_SPECS.rearArchRadius;

  for (const door of MUSTANG_DOOR_SPECS) {
    assert.ok(door.zFront < frontArchRearZ - 0.04, `${door.id} must clear front arch`);
    assert.ok(door.zRear > rearArchFrontZ + 0.04, `${door.id} must clear rear arch`);
  }
});

test('mustang yToBodyV is an exact inverse of evalMustangBodySidePoint height', () => {
  for (const z of [-1.6, -1.2, 1.2, 1.6]) {
    for (const v of [0.15, 0.5, 0.78, 0.94]) {
      const pt = evalMustangBodySidePoint(z, v);
      const vBack = mustangYToBodyV(z, pt.y);
      assert.ok(Math.abs(vBack - v) < 1e-4, `mustangYToBodyV mismatch at z=${z}, v=${v}: got ${vBack}`);
    }
  }
});

test('mustang front and rear wraps stitch seamlessly with G1 flare decay and wheels touch y=0', () => {
  assert.equal(evalMustangFenderFlare(MUSTANG_SPECS.zFrontWrap, 0.45), 0);
  assert.equal(evalMustangFenderFlare(MUSTANG_SPECS.zRearWrap, 0.45), 0);

  for (const v of [0.05, 0.5, 0.95]) {
    const fSide = evalMustangBodySidePoint(MUSTANG_SPECS.zFrontWrap, v);
    const fWrap = evalMustangFrontHorseshoe(1.0, v, MUSTANG_SPECS.zFrontWrap);
    assert.ok(Math.abs(fSide.x - fWrap.x) < 1e-4);
    assert.ok(Math.abs(fSide.y - fWrap.y) < 1e-4);

    const rSide = evalMustangBodySidePoint(MUSTANG_SPECS.zRearWrap, v);
    const rWrap = evalMustangRearHorseshoe(1.0, v, MUSTANG_SPECS.zRearWrap);
    assert.ok(Math.abs(rSide.x - rWrap.x) < 1e-4);
    assert.ok(Math.abs(rSide.y - rWrap.y) < 1e-4);
  }

  for (const wheel of MUSTANG_WHEEL_SPECS) {
    assert.ok(Math.abs(wheel.y - wheel.radius) < 1e-6, `${wheel.id} must touch y=0`);
  }

  const belt = evalMustangGreenhouseSidePoint(-0.2, 0);
  const roof = evalMustangGreenhouseSidePoint(-0.2, 1);
  assert.ok(roof.x < belt.x - 0.16, 'Mustang coupe greenhouse should taper sleekly inward');
});
