import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MALIBU18_DOOR_SPECS,
  MALIBU18_SPECS,
  MALIBU18_WHEEL_SPECS,
  evalMalibu18ArchFlare,
  evalMalibu18BodySidePoint,
  evalMalibu18FrontHorseshoe,
  evalMalibu18RearHorseshoe,
  evalMalibu18RoofCenterY,
  malibu18YToBodyV,
} from './malibu18Dimensions';

test('2018 Chevy Malibu maintains authentic 9th-gen sleek fastback midsize sedan proportions', () => {
  assert.ok(MALIBU18_SPECS.length > 4.85 && MALIBU18_SPECS.length < 5.00);
  assert.ok(MALIBU18_SPECS.width > 1.82 && MALIBU18_SPECS.width < 1.90);
  assert.ok(MALIBU18_SPECS.height > 1.42 && MALIBU18_SPECS.height < 1.48);
  const midDoor = evalMalibu18BodySidePoint(0, 0.55);
  assert.ok(midDoor.x > 0.89 && midDoor.x < 0.95);
  // Fastback roof flows smoothly down to short rear deck
  assert.ok(evalMalibu18RoofCenterY(-0.08) > evalMalibu18RoofCenterY(-1.44) + 0.18);
});

test('2018 Chevy Malibu has 4 symmetrical doors that clear both wheel arches', () => {
  assert.equal(MALIBU18_DOOR_SPECS.length, 4);
  const frontArchBack = MALIBU18_SPECS.frontAxleZ - MALIBU18_SPECS.frontArchRadius;
  const rearArchFront = MALIBU18_SPECS.rearAxleZ + MALIBU18_SPECS.rearArchRadius;

  for (const door of MALIBU18_DOOR_SPECS) {
    assert.ok(
      door.zFront < frontArchBack - 0.05,
      `${door.nodeName} front edge (${door.zFront}) must clear front arch (${frontArchBack})`,
    );
    assert.ok(
      door.zRear > rearArchFront + 0.01,
      `${door.nodeName} rear edge (${door.zRear}) must clear rear arch (${rearArchFront})`,
    );
    assert.ok(door.zFront > door.zRear);
  }
});

test('malibu18YToBodyV is an accurate inverse of evalMalibu18BodySidePoint.y', () => {
  for (const z of [-1.86, -1.37, 0.0, 1.46, 1.88]) {
    for (const v of [0.05, 0.28, 0.52, 0.78, 0.96]) {
      const pt = evalMalibu18BodySidePoint(z, v);
      const vInv = malibu18YToBodyV(z, pt.y);
      assert.ok(
        Math.abs(vInv - v) < 1e-4,
        `Inverse mismatch at z=${z}, v=${v}: got ${vInv}`,
      );
    }
  }
});

test('2018 Malibu front and rear horseshoes stitch seamlessly with zero gap and zero arch ridge', () => {
  assert.equal(evalMalibu18ArchFlare(MALIBU18_SPECS.zFrontWrap, 0.5), 0);
  assert.equal(evalMalibu18ArchFlare(MALIBU18_SPECS.zRearWrap, 0.5), 0);

  for (const v of [0.0, 0.35, 0.72, 1.0]) {
    const fSide = evalMalibu18BodySidePoint(MALIBU18_SPECS.zFrontWrap, v);
    const fNose = evalMalibu18FrontHorseshoe(1.0, v, MALIBU18_SPECS.zFrontWrap);
    assert.ok(Math.abs(fSide.x - fNose.x) < 1e-6);
    assert.ok(Math.abs(fSide.y - fNose.y) < 1e-6);
    assert.ok(Math.abs(MALIBU18_SPECS.zFrontWrap - fNose.z) < 1e-6);

    const rSide = evalMalibu18BodySidePoint(MALIBU18_SPECS.zRearWrap, v);
    const rTail = evalMalibu18RearHorseshoe(1.0, v, MALIBU18_SPECS.zRearWrap);
    assert.ok(Math.abs(rSide.x - rTail.x) < 1e-6);
    assert.ok(Math.abs(rSide.y - rTail.y) < 1e-6);
    assert.ok(Math.abs(MALIBU18_SPECS.zRearWrap - rTail.z) < 1e-6);
  }
});

test('2018 Malibu features sculpted bodyside wave scallop and all 4 wheels sit flush on y = 0', () => {
  // Lower door boomerang wave indents cleanly mid-door compared to shoulder spear
  const shoulder = evalMalibu18BodySidePoint(0.0, 0.80);
  const scallop = evalMalibu18BodySidePoint(0.0, 0.34);
  assert.ok(shoulder.x > scallop.x + 0.005, '2018 Malibu must exhibit sculpted lower door wave');

  assert.equal(MALIBU18_WHEEL_SPECS.length, 4);
  for (const w of MALIBU18_WHEEL_SPECS) {
    assert.ok(Math.abs(w.y - w.radius) < 1e-6, `${w.id} must touch y = 0`);
  }
});
