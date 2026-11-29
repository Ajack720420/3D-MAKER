import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAR_SPECS,
  DOOR_SPECS,
  WHEEL_SPECS,
  CAMERA_PRESETS,
  evalBeltY,
  evalBodySidePoint,
  evalFrontHorseshoePoint,
  evalGreenhouseSidePoint,
  evalRearHorseshoePoint,
  evalRoofCenterY,
  evalWidebodyFlare,
} from './carDimensions';

test('car has exactly 4 distinct separate door definitions with mirror symmetry', () => {
  assert.equal(DOOR_SPECS.length, 4);

  const fl = DOOR_SPECS.find((d) => d.id === 'frontLeft')!;
  const fr = DOOR_SPECS.find((d) => d.id === 'frontRight')!;
  const rl = DOOR_SPECS.find((d) => d.id === 'rearLeft')!;
  const rr = DOOR_SPECS.find((d) => d.id === 'rearRight')!;

  assert.equal(fl.hingeX, -fr.hingeX);
  assert.equal(fl.hingeZ, fr.hingeZ);
  assert.equal(fl.maxOpenRad, -fr.maxOpenRad);

  assert.equal(rl.hingeX, -rr.hingeX);
  assert.equal(rl.hingeZ, rr.hingeZ);
  assert.equal(rl.maxOpenRad, -rr.maxOpenRad);
});

test('doors sit cleanly between front and rear wheel arches with zero overlap', () => {
  const frontArchRearEdge = CAR_SPECS.frontAxleZ - CAR_SPECS.frontArchRadius;
  const rearArchFrontEdge = CAR_SPECS.rearAxleZ + CAR_SPECS.rearArchRadius;

  for (const door of DOOR_SPECS) {
    assert.ok(
      door.zFront < frontArchRearEdge,
      `${door.nodeName} zFront (${door.zFront}) must stay behind front arch (${frontArchRearEdge})`,
    );
    assert.ok(
      door.zRear > rearArchFrontEdge,
      `${door.nodeName} zRear (${door.zRear}) must stay ahead of rear arch (${rearArchFrontEdge})`,
    );
    assert.ok(door.zFront > door.zRear, `${door.nodeName} zFront must exceed zRear`);
  }
});

test('front and rear doors have non-overlapping Z spans with clean panel gap', () => {
  const fl = DOOR_SPECS.find((d) => d.id === 'frontLeft')!;
  const rl = DOOR_SPECS.find((d) => d.id === 'rearLeft')!;
  const gap = fl.zRear - rl.zFront;
  assert.ok(gap > 0.002 && gap < 0.02, `Expected 2-20mm panel gap, got ${gap}`);
});

test('widebody flares widen the body over both front and rear axles', () => {
  const waistFlare = evalWidebodyFlare(-0.15, 0.5);
  const frontFlare = evalWidebodyFlare(CAR_SPECS.frontAxleZ, 0.5);
  const rearFlare = evalWidebodyFlare(CAR_SPECS.rearAxleZ, 0.5);

  assert.equal(waistFlare, 0);
  assert.ok(frontFlare > 0.05, `Front flare should bulge > 5cm, got ${frontFlare}`);
  assert.ok(rearFlare > frontFlare, 'Rear widebody flare should be wider than front flare');
});

test('greenhouse tumblehome narrows smoothly upward from beltline to roof', () => {
  const belt = evalGreenhouseSidePoint(-0.25, 0);
  const roof = evalGreenhouseSidePoint(-0.25, 1);

  assert.ok(roof.y > belt.y + 0.3, 'Roof must rise >30cm above beltline');
  assert.ok(roof.x < belt.x - 0.15, 'Greenhouse must narrow inward (tumblehome)');
  assert.ok(evalRoofCenterY(-0.25) > evalBeltY(-0.25));
});

test('all 4 wheels sit flush on ground plane y=0 and tuck inside widebody fenders', () => {
  assert.equal(WHEEL_SPECS.length, 4);
  for (const w of WHEEL_SPECS) {
    assert.equal(w.y - w.radius, 0, `${w.id} bottom must touch y=0`);
    const outerTireX = Math.abs(w.x) + w.width * 0.5;
    const fenderSide = evalBodySidePoint(w.z, 0.55);
    assert.ok(
      fenderSide.x >= outerTireX - 0.02,
      `${w.id} outer edge (${outerTireX.toFixed(3)}) should sit flush inside widebody flare (${fenderSide.x.toFixed(3)})`,
    );
  }
});

test('all 5 studio reference camera presets are defined with valid framing', () => {
  assert.equal(CAMERA_PRESETS.length, 5);
  const ids = new Set(CAMERA_PRESETS.map((p) => p.id));
  for (const id of ['hero', 'side', 'front', 'rear', 'wheel'] as const) {
    assert.ok(ids.has(id), `Missing camera preset ${id}`);
  }
});

test('front and rear horseshoe wraps stitch seamlessly to fenders with rounded shoulder fillet', () => {
  for (const v of [0.1, 0.5, 0.9, 1.0]) {
    const frontSide = evalBodySidePoint(2.12, v);
    const frontWrap = evalFrontHorseshoePoint(1, v, 2.12);
    assert.ok(Math.abs(frontWrap.x - frontSide.x) < 1e-4, `Front wrap X mismatch at v=${v}`);
    assert.ok(Math.abs(frontWrap.y - frontSide.y) < 1e-4, `Front wrap Y mismatch at v=${v}`);
    assert.ok(Math.abs(frontWrap.z - 2.12) < 1e-4, `Front wrap Z mismatch at v=${v}`);

    const rearSide = evalBodySidePoint(-2.14, v);
    const rearWrap = evalRearHorseshoePoint(-1, v, -2.14);
    assert.ok(Math.abs(rearWrap.x - -rearSide.x) < 1e-4, `Rear wrap X mismatch at v=${v}`);
    assert.ok(Math.abs(rearWrap.y - rearSide.y) < 1e-4, `Rear wrap Y mismatch at v=${v}`);
    assert.ok(Math.abs(rearWrap.z - -2.14) < 1e-4, `Rear wrap Z mismatch at v=${v}`);
  }

  // Shoulder fillet curves smoothly inward over v in [0.84, 1.0]
  const preShoulder = evalBodySidePoint(0.0, 0.84);
  const topShoulder = evalBodySidePoint(0.0, 1.0);
  assert.ok(
    preShoulder.x - topShoulder.x > 0.04,
    'Upper body shoulder must roll inward >4cm for Class-A rounded edge',
  );
});
