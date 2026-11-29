import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HARLEY_PART_SPECS,
  HARLEY_SPECS,
  computeHarleyForkOffset,
  evalHarleyTankHalfW,
  evalHarleyTankTopY,
} from './harleySpecs';

test('Harley-Davidson Softail 114 has authentic long low-slung American cruiser proportions', () => {
  const wb = HARLEY_SPECS.frontAxleZ - HARLEY_SPECS.rearAxleZ;
  assert.ok(Math.abs(wb - HARLEY_SPECS.wheelbase) < 1e-6);
  assert.ok(wb >= 1.60 && wb <= 1.72, `Cruiser wheelbase ${wb}m should be long and low-slung`);
  assert.ok(HARLEY_SPECS.seatY < 0.70, 'Cruiser seat height must sit low (< 0.70m)');
  assert.ok(HARLEY_SPECS.rearTireWidth > HARLEY_SPECS.frontTireWidth, 'Fat 240mm rear tire wider than front');
  assert.ok(HARLEY_SPECS.rakeDeg >= 29 && HARLEY_SPECS.rakeDeg <= 34, 'Cruiser rake must be laid-back (~31 deg)');
});

test('Harley 31-degree raked front fork triple-clamp offset is geometrically valid', () => {
  const offset = computeHarleyForkOffset();
  assert.ok(offset > -0.05 && offset < 0.12, `Fork offset ${offset.toFixed(4)}m should be realistic cruiser offset`);
  assert.ok(Math.abs(HARLEY_SPECS.vTwinHalfAngleRad * 2 - (45 * Math.PI) / 180) < 1e-6, '45-degree included V-Twin angle');
});

test('Harley teardrop fuel tank is wide in front shoulders and tapers smoothly toward solo seat', () => {
  const wRear = evalHarleyTankHalfW(0.05);
  const wMid = evalHarleyTankHalfW(0.62);
  const yRear = evalHarleyTankTopY(0.0);
  const yPeak = evalHarleyTankTopY(0.58);
  assert.ok(wMid > wRear + 0.08, 'Teardrop tank must flare wide in front shoulders');
  assert.ok(yPeak > yRear + 0.12, 'Tank crown must rise cleanly above rear saddle lip');
});

test('Harley modular cruiser parts have 4 distinct nodes and non-zero explode vectors', () => {
  assert.equal(HARLEY_PART_SPECS.length, 4);
  const names = new Set(HARLEY_PART_SPECS.map((p) => p.nodeName));
  assert.equal(names.size, 4);
  for (const part of HARLEY_PART_SPECS) {
    const [ex, ey, ez] = part.explodeOffset;
    assert.ok(Math.hypot(ex, ey, ez) > 0.25);
  }
});
