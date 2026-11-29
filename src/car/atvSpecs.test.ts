import test from 'node:test';
import assert from 'node:assert/strict';
import { ATV_PART_SPECS, ATV_SPECS, evalAtvSeatTopY, getAtvWheelCenters } from './atvSpecs';

test('TrailHawk 700 4x4 ATV has authentic quad off-road stance and high ground clearance', () => {
  const wb = ATV_SPECS.frontAxleZ - ATV_SPECS.rearAxleZ;
  assert.ok(Math.abs(wb - ATV_SPECS.wheelbase) < 1e-6);
  assert.ok(wb >= 1.22 && wb <= 1.36, `ATV wheelbase ${wb}m should be compact and agile`);
  assert.ok(ATV_SPECS.groundClearanceY >= 0.25, 'ATV must have >= 25cm off-road ground clearance');
  assert.ok(ATV_SPECS.frontTrackHalfX * 2 >= 0.90, 'Wide ATV track for off-road stability');
  assert.ok(ATV_SPECS.rearTireWidth > ATV_SPECS.frontTireWidth, 'Rear ATV knobby tires wider than front');
});

test('all 4 ATV knobby wheels sit flush on y = 0 with symmetric left/right track', () => {
  const wheels = getAtvWheelCenters();
  assert.equal(wheels.length, 4);
  for (const w of wheels) {
    assert.ok(Math.abs(w.y - w.radius) < 1e-6, `${w.id} tire bottom must rest strictly at y = 0`);
  }
  const fl = wheels.find((w) => w.id === 'FL')!;
  const fr = wheels.find((w) => w.id === 'FR')!;
  assert.equal(fl.x, -fr.x);
  assert.equal(fl.z, fr.z);
});

test('ATV seat spline forms realistic ergonomic dip rising into front shroud', () => {
  const yMid = evalAtvSeatTopY(0.5);
  const yFront = evalAtvSeatTopY(1.0);
  assert.ok(yFront > yMid + 0.04, 'ATV body rises smoothly from rider saddle to front shroud');
});

test('ATV modular bodywork and utility racks have 4 distinct nodes and non-zero explode vectors', () => {
  assert.equal(ATV_PART_SPECS.length, 4);
  const names = new Set(ATV_PART_SPECS.map((p) => p.nodeName));
  assert.equal(names.size, 4);
  for (const part of ATV_PART_SPECS) {
    const [ex, ey, ez] = part.explodeOffset;
    assert.ok(Math.hypot(ex, ey, ez) > 0.25);
  }
});
