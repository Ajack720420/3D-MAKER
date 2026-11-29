import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MUSTANG06_DOOR_SPECS,
  MUSTANG06_SPECS,
  MUSTANG06_WHEEL_SPECS,
  evalMustang06BeltY,
  evalMustang06BodySidePoint,
  evalMustang06FenderFlare,
  evalMustang06FrontHorseshoe,
  evalMustang06FrontNoseZ,
  evalMustang06RearHorseshoe,
  evalMustang06WindshieldCenterY,
  evalMustang06WindshieldHalfWidth,
  mustang06YToBodyV,
} from './mustang06Dimensions';

test('2006 mustang convertible has classic flat retro beltline, open-top windshield header, and forward-slanted nose', () => {
  const wsTopY = evalMustang06WindshieldCenterY(MUSTANG06_SPECS.zWindshieldTop);
  assert.ok(wsTopY > 1.28 && wsTopY < 1.34, `Expected S197 windshield top ~1.31m, got ${wsTopY.toFixed(3)}m`);

  const wsTopW = evalMustang06WindshieldHalfWidth(MUSTANG06_SPECS.zWindshieldTop);
  const wsBotW = evalMustang06WindshieldHalfWidth(MUSTANG06_SPECS.zWindshieldBase);
  assert.ok(wsTopW < wsBotW - 0.10, 'Convertible windshield frame should taper upward cleanly');

  // Classic flat horizontal S197 convertible beltline across rear quarter and rear deck
  const rearDeckY = evalMustang06BeltY(MUSTANG06_SPECS.zRear);
  const rearQuarterY = evalMustang06BeltY(MUSTANG06_SPECS.rearAxleZ);
  assert.ok(Math.abs(rearQuarterY - rearDeckY) < 0.025, '2006 Convertible rear deck should remain flat and retro');

  // Iconic 2006 S197 forward-slanted retro shark-nose overhang
  assert.ok(
    evalMustang06FrontNoseZ(0.76) > evalMustang06FrontNoseZ(0.26) + 0.04,
    '2006 Mustang retro nose should slant forward at upper grille brow',
  );

  // Subtle retro C-scoop indents mid-door cleanly
  const midDoor = evalMustang06BodySidePoint(0.0, 0.44);
  const upperDoor = evalMustang06BodySidePoint(0.0, 0.72);
  assert.ok(midDoor.x < upperDoor.x + 0.02, 'Classic S197 C-scoop should subtly indent mid-door flank');
});

test('2006 mustang convertible has 4 symmetrical doors clearing both wheel arches', () => {
  assert.equal(MUSTANG06_DOOR_SPECS.length, 4);
  const frontArchRearZ = MUSTANG06_SPECS.frontAxleZ - MUSTANG06_SPECS.frontArchRadius;
  const rearArchFrontZ = MUSTANG06_SPECS.rearAxleZ + MUSTANG06_SPECS.rearArchRadius;

  for (const door of MUSTANG06_DOOR_SPECS) {
    assert.ok(door.zFront < frontArchRearZ - 0.04, `${door.id} must clear front wheel arch`);
    assert.ok(door.zRear > rearArchFrontZ + 0.04, `${door.id} must clear rear wheel arch`);
  }
});

test('2006 mustang convertible yToBodyV is an exact inverse of evalMustang06BodySidePoint height', () => {
  for (const z of [-1.6, -1.2, 1.2, 1.6]) {
    for (const v of [0.15, 0.5, 0.78, 0.94]) {
      const pt = evalMustang06BodySidePoint(z, v);
      const vBack = mustang06YToBodyV(z, pt.y);
      assert.ok(Math.abs(vBack - v) < 1e-4, `mustang06YToBodyV mismatch at z=${z}, v=${v}: got ${vBack}`);
    }
  }
});

test('2006 mustang convertible front and rear wraps stitch seamlessly with G1 flare decay and wheels on y=0', () => {
  assert.equal(evalMustang06FenderFlare(MUSTANG06_SPECS.zFrontWrap, 0.45), 0);
  assert.equal(evalMustang06FenderFlare(MUSTANG06_SPECS.zRearWrap, 0.45), 0);

  for (const v of [0.05, 0.5, 0.95]) {
    const fSide = evalMustang06BodySidePoint(MUSTANG06_SPECS.zFrontWrap, v);
    const fWrap = evalMustang06FrontHorseshoe(1.0, v, MUSTANG06_SPECS.zFrontWrap);
    assert.ok(Math.abs(fSide.x - fWrap.x) < 1e-4);
    assert.ok(Math.abs(fSide.y - fWrap.y) < 1e-4);

    const rSide = evalMustang06BodySidePoint(MUSTANG06_SPECS.zRearWrap, v);
    const rWrap = evalMustang06RearHorseshoe(1.0, v, MUSTANG06_SPECS.zRearWrap);
    assert.ok(Math.abs(rSide.x - rWrap.x) < 1e-4);
    assert.ok(Math.abs(rSide.y - rWrap.y) < 1e-4);
  }

  for (const wheel of MUSTANG06_WHEEL_SPECS) {
    assert.ok(Math.abs(wheel.y - wheel.radius) < 1e-6, `${wheel.id} must touch y=0`);
  }
});
