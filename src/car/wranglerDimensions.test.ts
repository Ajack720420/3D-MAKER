import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WRANGLER_DOOR_SPECS,
  WRANGLER_SPECS,
  WRANGLER_WHEEL_SPECS,
  evalWranglerHoodY,
  evalWranglerTubHalfWidth,
  evalWranglerWindshieldPoint,
} from './wranglerDimensions';

test('wrangler rubicon has tall boxy off-road height, >30cm ground clearance, and steep upright windshield', () => {
  assert.ok(WRANGLER_SPECS.roofY > 1.80, 'Wrangler Freedom Hardtop roof should exceed 1.80m');
  assert.ok(WRANGLER_SPECS.rockerY > 0.30, 'Wrangler Rubicon ground clearance should exceed 30cm');

  const wsBot = evalWranglerWindshieldPoint(0);
  const wsTop = evalWranglerWindshieldPoint(1);
  const rakeSlope = (wsTop.y - wsBot.y) / Math.abs(wsBot.z - wsTop.z);
  assert.ok(rakeSlope > 1.35, `Wrangler windshield should be steep & upright (slope=${rakeSlope})`);
});

test('wrangler rubicon hood tapers cleanly toward iconic 7-slot front grille and flares clear 33-inch tires', () => {
  const tubMid = evalWranglerTubHalfWidth(0.0);
  const noseW = evalWranglerTubHalfWidth(WRANGLER_SPECS.zGrilleFront);
  assert.ok(noseW < tubMid - 0.08, 'Wrangler nose should taper cleanly inward from cab tub');

  const cowlY = evalWranglerHoodY(WRANGLER_SPECS.zCowl);
  const grilleY = evalWranglerHoodY(WRANGLER_SPECS.zGrilleFront);
  assert.ok(cowlY > grilleY && grilleY > 1.12, 'Wrangler flat hood should stay tall & commanding at 7-slot grille');

  const outerTireX = WRANGLER_SPECS.wheelTrackHalf + WRANGLER_SPECS.tireWidth * 0.5;
  assert.ok(
    WRANGLER_SPECS.flareOuterHalfW >= outerTireX - 0.01,
    `High-clearance fender flares (${WRANGLER_SPECS.flareOuterHalfW}) should cover 33" off-road tires (${outerTireX})`,
  );
});

test('wrangler rubicon has 4 symmetrical doors with mirror hinges clearing both 33-inch axles', () => {
  assert.equal(WRANGLER_DOOR_SPECS.length, 4);
  const fl = WRANGLER_DOOR_SPECS.find((d) => d.id === 'frontLeft')!;
  const fr = WRANGLER_DOOR_SPECS.find((d) => d.id === 'frontRight')!;
  assert.equal(fl.hingeX, -fr.hingeX);
  assert.equal(fl.hingeZ, fr.hingeZ);

  const frontWheelRear = WRANGLER_SPECS.frontAxleZ - WRANGLER_SPECS.wheelRadius;
  const rearWheelFront = WRANGLER_SPECS.rearAxleZ + WRANGLER_SPECS.wheelRadius;
  assert.ok(WRANGLER_SPECS.doorFrontZStart < frontWheelRear - 0.20, 'front door must clear front 33" tire');
  assert.ok(WRANGLER_SPECS.doorRearZEnd > rearWheelFront + 0.04, 'rear door must clear rear 33" tire');
});

test('all 4 Wrangler Rubicon 33-inch off-road wheels sit flush on ground plane y=0', () => {
  assert.equal(WRANGLER_WHEEL_SPECS.length, 4);
  for (const w of WRANGLER_WHEEL_SPECS) {
    assert.ok(Math.abs(w.y - w.radius) < 1e-6, `${w.id} should sit flush on y=0`);
    assert.ok(w.radius >= 0.43, `${w.id} should be a chunky 33-inch off-road tire`);
  }
});
