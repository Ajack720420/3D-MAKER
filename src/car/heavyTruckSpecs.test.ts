import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BRINKS_DOOR_SPECS,
  BRINKS_SPECS,
  BRINKS_WHEEL_SPECS,
  SWAT_DOOR_SPECS,
  SWAT_SPECS,
  SWAT_WHEEL_SPECS,
  evalHeavySideDecalZ,
  evalSwatHalfWidthAtY,
} from './heavyTruckSpecs';

test('Detroit SWAT Van has commanding armored proportions, grounded wheels, and turret clearance', () => {
  assert.ok(SWAT_SPECS.zFront - SWAT_SPECS.zRear >= 5.6, 'SWAT length >= 5.6m');
  assert.ok(SWAT_SPECS.roofY >= 2.25 && SWAT_SPECS.roofY <= 2.55, 'Commanding tactical roof height');
  assert.ok(SWAT_SPECS.rockerY >= 0.42, 'High tactical ground clearance');

  // Armored upper tumblehome narrows cleanly from shoulder to roof
  assert.equal(evalSwatHalfWidthAtY(1.0), SWAT_SPECS.halfWidth);
  assert.ok(evalSwatHalfWidthAtY(SWAT_SPECS.roofY) < SWAT_SPECS.halfWidth - 0.10);

  // All 4 wheels rest flush on ground plane y = 0 and clear wheel arches
  for (const w of SWAT_WHEEL_SPECS) {
    assert.equal(w.y, w.radius);
    assert.ok(SWAT_SPECS.archRadius > w.radius + 0.05);
  }
});

test('Detroit SWAT Van 4 armored doors are symmetrical and strictly clear front and rear arches', () => {
  assert.equal(SWAT_DOOR_SPECS.length, 4);
  const frontArchRearZ = SWAT_SPECS.frontAxleZ - SWAT_SPECS.archRadius;
  const rearArchFrontZ = SWAT_SPECS.rearAxleZ + SWAT_SPECS.archRadius;

  for (const d of SWAT_DOOR_SPECS) {
    assert.ok(d.zFront < frontArchRearZ, `${d.id} clears front wheel arch`);
    assert.ok(d.zRear > rearArchFrontZ, `${d.id} clears rear wheel arch`);
    assert.ok(d.zFront > d.zRear, `${d.id} spans forward-to-rear`);
    assert.equal(Math.sign(d.maxOpenRad), -d.side, `${d.id} swings outward away from body`);
  }
});

test('Brinks Armored Truck has authentic commercial chassis + tall vault box and clear doors', () => {
  assert.ok(BRINKS_SPECS.zFront - BRINKS_SPECS.zRear >= 5.8, 'Brinks truck length >= 5.8m');
  assert.ok(BRINKS_SPECS.vaultRoofY > BRINKS_SPECS.cabRoofY + 0.10, 'Vault rises cleanly above cab');
  assert.ok(BRINKS_SPECS.vaultHalfWidth > BRINKS_SPECS.cabHalfWidth, 'Vault is wider than cab');

  for (const w of BRINKS_WHEEL_SPECS) {
    assert.equal(w.y, w.radius);
    assert.ok(BRINKS_SPECS.archRadius > w.radius + 0.05);
  }

  const frontArchRearZ = BRINKS_SPECS.frontAxleZ - BRINKS_SPECS.archRadius;
  const rearArchFrontZ = BRINKS_SPECS.rearAxleZ + BRINKS_SPECS.archRadius;
  for (const d of BRINKS_DOOR_SPECS) {
    assert.ok(d.zFront < frontArchRearZ, `${d.id} clears front wheel arch`);
    assert.ok(d.zRear > rearArchFrontZ, `${d.id} clears rear wheel arch`);
    assert.equal(Math.sign(d.maxOpenRad), -d.side, `${d.id} swings outward away from body`);
  }
});

test('Heavy truck side livery UV mapping faces outward and reads left-to-right on both sides', () => {
  const zFront = 1.0;
  const zRear = -1.5;

  // Driver side (+X): u=0 -> zFront (+1.0), u=1 -> zRear (-1.5) => dz < 0 => (0,0,-1) x (0,1,0) = (+1,0,0) outward!
  assert.equal(evalHeavySideDecalZ(0, zFront, zRear, 1), zFront);
  assert.equal(evalHeavySideDecalZ(1, zFront, zRear, 1), zRear);

  // Passenger side (-X): u=0 -> zRear (-1.5), u=1 -> zFront (+1.0) => dz > 0 => (0,0,+1) x (0,1,0) = (-1,0,0) outward!
  assert.equal(evalHeavySideDecalZ(0, zFront, zRear, -1), zRear);
  assert.equal(evalHeavySideDecalZ(1, zFront, zRear, -1), zFront);
});
