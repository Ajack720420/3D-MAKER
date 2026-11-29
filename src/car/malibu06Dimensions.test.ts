import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MALIBU06_DOOR_SPECS,
  MALIBU06_SPECS,
  MALIBU06_WHEEL_SPECS,
  evalMalibu06ArchFlare,
  evalMalibu06BodySidePoint,
  evalMalibu06FrontHorseshoe,
  evalMalibu06RearHorseshoe,
  malibu06YToBodyV,
} from './malibu06Dimensions';

test('2006 Chevy Malibu maintains authentic 6th-gen midsize 4-door sedan proportions', () => {
  assert.ok(MALIBU06_SPECS.length > 4.7 && MALIBU06_SPECS.length < 4.9);
  assert.ok(MALIBU06_SPECS.width > 1.74 && MALIBU06_SPECS.width < 1.84);
  assert.ok(MALIBU06_SPECS.height > 1.43 && MALIBU06_SPECS.height < 1.50);
  const midDoor = evalMalibu06BodySidePoint(0, 0.55);
  assert.ok(midDoor.x > 0.86 && midDoor.x < 0.91, `Expected trim Malibu half-width, got ${midDoor.x}`);
});

test('2006 Chevy Malibu has 4 symmetrical doors that clear both wheel arches', () => {
  assert.equal(MALIBU06_DOOR_SPECS.length, 4);
  const frontArchBack = MALIBU06_SPECS.frontAxleZ - MALIBU06_SPECS.frontArchRadius;
  const rearArchFront = MALIBU06_SPECS.rearAxleZ + MALIBU06_SPECS.rearArchRadius;

  for (const door of MALIBU06_DOOR_SPECS) {
    assert.ok(
      door.zFront < frontArchBack - 0.04,
      `${door.nodeName} front edge (${door.zFront}) must clear front wheel arch (${frontArchBack})`,
    );
    assert.ok(
      door.zRear > rearArchFront + 0.01,
      `${door.nodeName} rear edge (${door.zRear}) must clear rear wheel arch (${rearArchFront})`,
    );
    assert.ok(door.zFront > door.zRear);
  }
});

test('malibu06YToBodyV is an accurate inverse of evalMalibu06BodySidePoint.y', () => {
  for (const z of [-1.75, -1.32, 0.0, 1.38, 1.82]) {
    for (const v of [0.05, 0.25, 0.5, 0.78, 0.96]) {
      const pt = evalMalibu06BodySidePoint(z, v);
      const vInv = malibu06YToBodyV(z, pt.y);
      assert.ok(
        Math.abs(vInv - v) < 1e-4,
        `Inverse mismatch at z=${z}, v=${v}: got ${vInv}`,
      );
    }
  }
});

test('Malibu front and rear horseshoes stitch seamlessly with zero gap and zero arch ridge', () => {
  assert.equal(evalMalibu06ArchFlare(MALIBU06_SPECS.zFrontWrap, 0.5), 0);
  assert.equal(evalMalibu06ArchFlare(MALIBU06_SPECS.zRearWrap, 0.5), 0);

  for (const v of [0.0, 0.35, 0.7, 1.0]) {
    const fSide = evalMalibu06BodySidePoint(MALIBU06_SPECS.zFrontWrap, v);
    const fNose = evalMalibu06FrontHorseshoe(1.0, v, MALIBU06_SPECS.zFrontWrap);
    assert.ok(Math.abs(fSide.x - fNose.x) < 1e-6);
    assert.ok(Math.abs(fSide.y - fNose.y) < 1e-6);
    assert.ok(Math.abs(MALIBU06_SPECS.zFrontWrap - fNose.z) < 1e-6);

    const rSide = evalMalibu06BodySidePoint(MALIBU06_SPECS.zRearWrap, v);
    const rTail = evalMalibu06RearHorseshoe(1.0, v, MALIBU06_SPECS.zRearWrap);
    assert.ok(Math.abs(rSide.x - rTail.x) < 1e-6);
    assert.ok(Math.abs(rSide.y - rTail.y) < 1e-6);
    assert.ok(Math.abs(MALIBU06_SPECS.zRearWrap - rTail.z) < 1e-6);
  }
});

test('all 4 Malibu wheels sit flush on y = 0', () => {
  assert.equal(MALIBU06_WHEEL_SPECS.length, 4);
  for (const wheel of MALIBU06_WHEEL_SPECS) {
    assert.ok(Math.abs(wheel.y - wheel.radius) < 1e-6);
  }
});
