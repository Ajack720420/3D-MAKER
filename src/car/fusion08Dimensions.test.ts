import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FUSION08_DOOR_SPECS,
  FUSION08_SPECS,
  FUSION08_WHEEL_SPECS,
  evalFusion08ArchFlare,
  evalFusion08BodySidePoint,
  evalFusion08FrontHorseshoe,
  evalFusion08RearHorseshoe,
  fusion08YToBodyV,
} from './fusion08Dimensions';

test('2008 Ford Fusion maintains authentic midsize 4-door sedan proportions', () => {
  assert.ok(FUSION08_SPECS.length > 4.7 && FUSION08_SPECS.length < 4.95);
  assert.ok(FUSION08_SPECS.width > 1.78 && FUSION08_SPECS.width < 1.90);
  assert.ok(FUSION08_SPECS.height > 1.42 && FUSION08_SPECS.height < 1.50);
  // Non-widebody clean midsize sedan stance + rising wedge beltline
  const midDoor = evalFusion08BodySidePoint(0, 0.55);
  assert.ok(midDoor.x > 0.88 && midDoor.x < 0.94, `Expected midsize half-width, got ${midDoor.x}`);
  const frontBelt = evalFusion08BodySidePoint(1.84, 1.0);
  const rearBelt = evalFusion08BodySidePoint(-1.84, 1.0);
  assert.ok(rearBelt.y > frontBelt.y + 0.16, '2009 Fusion must have a crisp rising wedge beltline');
});

test('2008 Ford Fusion has 4 symmetrical doors that clear both front and rear wheel arches', () => {
  assert.equal(FUSION08_DOOR_SPECS.length, 4);
  const frontArchBack = FUSION08_SPECS.frontAxleZ - FUSION08_SPECS.frontArchRadius;
  const rearArchFront = FUSION08_SPECS.rearAxleZ + FUSION08_SPECS.rearArchRadius;

  for (const door of FUSION08_DOOR_SPECS) {
    assert.ok(
      door.zFront < frontArchBack - 0.05,
      `${door.nodeName} front edge (${door.zFront}) must clear front wheel arch (${frontArchBack})`,
    );
    assert.ok(
      door.zRear > rearArchFront + 0.01,
      `${door.nodeName} rear edge (${door.zRear}) must clear rear wheel arch (${rearArchFront})`,
    );
    assert.ok(door.zFront > door.zRear);
  }
});

test('fusion08YToBodyV is an accurate inverse of evalFusion08BodySidePoint.y', () => {
  for (const z of [-1.8, -1.32, 0.0, 1.41, 1.85]) {
    for (const v of [0.05, 0.25, 0.5, 0.78, 0.96]) {
      const pt = evalFusion08BodySidePoint(z, v);
      const vInv = fusion08YToBodyV(z, pt.y);
      assert.ok(
        Math.abs(vInv - v) < 1e-4,
        `Inverse mismatch at z=${z}, v=${v}: got ${vInv}`,
      );
    }
  }
});

test('front and rear horseshoes stitch seamlessly with zero gap to side fenders and zero arch crease', () => {
  // Arch flare must decay completely to 0 at wrap boundaries
  assert.equal(evalFusion08ArchFlare(FUSION08_SPECS.zFrontWrap, 0.5), 0);
  assert.equal(evalFusion08ArchFlare(FUSION08_SPECS.zRearWrap, 0.5), 0);

  for (const v of [0.0, 0.35, 0.7, 1.0]) {
    const fWrapSide = evalFusion08BodySidePoint(FUSION08_SPECS.zFrontWrap, v);
    const fWrapNose = evalFusion08FrontHorseshoe(1.0, v, FUSION08_SPECS.zFrontWrap);
    assert.ok(Math.abs(fWrapSide.x - fWrapNose.x) < 1e-6);
    assert.ok(Math.abs(fWrapSide.y - fWrapNose.y) < 1e-6);
    assert.ok(Math.abs(FUSION08_SPECS.zFrontWrap - fWrapNose.z) < 1e-6);

    const rWrapSide = evalFusion08BodySidePoint(FUSION08_SPECS.zRearWrap, v);
    const rWrapTail = evalFusion08RearHorseshoe(1.0, v, FUSION08_SPECS.zRearWrap);
    assert.ok(Math.abs(rWrapSide.x - rWrapTail.x) < 1e-6);
    assert.ok(Math.abs(rWrapSide.y - rWrapTail.y) < 1e-6);
    assert.ok(Math.abs(FUSION08_SPECS.zRearWrap - rWrapTail.z) < 1e-6);
  }
});

test('all 4 wheels sit flush on y = 0 with balanced sedan track width', () => {
  assert.equal(FUSION08_WHEEL_SPECS.length, 4);
  for (const wheel of FUSION08_WHEEL_SPECS) {
    const bottomY = wheel.y - wheel.radius;
    assert.ok(Math.abs(bottomY) < 1e-6, `${wheel.id} bottom Y should be 0, got ${bottomY}`);
    assert.ok(wheel.width > 0.20 && wheel.width < 0.25);
  }
});
