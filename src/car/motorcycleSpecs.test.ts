import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MOTO_SPECS,
  MOTO_PART_SPECS,
  evalForkAxis,
  computeSteeringToAxleDistance,
  computeForkOffsetZ,
  evalTankTopY,
  evalTankHalfW,
} from './motorcycleSpecs';

test('Kurokawa R1000RR has authentic modern 1000cc Japanese superbike proportions', () => {
  const actualWheelbase = MOTO_SPECS.frontAxleZ - MOTO_SPECS.rearAxleZ;
  assert.ok(Math.abs(actualWheelbase - MOTO_SPECS.wheelbase) < 0.001, 'wheelbase matches axles');
  assert.ok(actualWheelbase >= 1.38 && actualWheelbase <= 1.46, '1000cc superbike wheelbase ~1.42m');

  const totalLength = MOTO_SPECS.zFront - MOTO_SPECS.zRear;
  assert.ok(totalLength >= 2.0 && totalLength <= 2.16, 'total length ~2.08m');

  assert.ok(MOTO_SPECS.seatY >= 0.80 && MOTO_SPECS.seatY <= 0.86, 'sportbike seat height ~825mm');
  assert.ok(MOTO_SPECS.windscreenPeakY > MOTO_SPECS.tankPeakY, 'windscreen rises above tank hump');
  assert.ok(MOTO_SPECS.rearTireWidth > MOTO_SPECS.frontTireWidth * 1.45, 'rear 200mm slick wider than front 120mm');
});

test('steering fork geometry aligns cleanly along 24-degree rake with realistic triple-clamp offset', () => {
  const s = computeSteeringToAxleDistance();
  const axleAxis = evalForkAxis(s);
  assert.ok(Math.abs(axleAxis.y - MOTO_SPECS.frontWheelRadius) < 0.001, 'fork reaches exact front axle height');

  const offsetZ = computeForkOffsetZ();
  // Real Japanese superbike triple-clamp offset is typically 22mm - 38mm (0.022 - 0.038m)
  assert.ok(offsetZ >= 0.015 && offsetZ <= 0.048, `triple clamp fork offset (${offsetZ.toFixed(3)}m) is realistic`);
});

test('sculpted fuel tank profile peaks cleanly in rider knee-grip zone and tapers at both ends', () => {
  const rearY = evalTankTopY(0);
  const midY = evalTankTopY(0.5);
  const frontY = evalTankTopY(1);
  assert.ok(midY > rearY + 0.14, 'tank arches cleanly above seat junction');
  assert.ok(midY > frontY + 0.10, 'tank drops down toward steering triple clamp');

  const midW = evalTankHalfW(0.5);
  assert.ok(midW > evalTankHalfW(0) + 0.06, 'muscular knee-grip flare in mid tank');
});

test('all 4 modular motorcycle bodywork parts have distinct node names and outward explode vectors', () => {
  assert.equal(MOTO_PART_SPECS.length, 4);
  const names = new Set(MOTO_PART_SPECS.map((p) => p.nodeName));
  assert.equal(names.size, 4);
  for (const part of MOTO_PART_SPECS) {
    const mag = Math.hypot(...part.explodeOffset);
    assert.ok(mag >= 0.2, `${part.nodeName} detaches visibly during explode`);
  }
});
