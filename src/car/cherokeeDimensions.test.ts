import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHEROKEE_DOOR_SPECS,
  CHEROKEE_SPECS,
  CHEROKEE_WHEEL_SPECS,
  cherokeeYToBodyV,
  evalCherokeeBodySidePoint,
  evalCherokeeFenderFlare,
  evalCherokeeFrontHorseshoe,
  evalCherokeeFrontNoseZ,
  evalCherokeeGreenhouseSidePoint,
  evalCherokeeRearHorseshoe,
  evalCherokeeRoofCenterY,
} from './cherokeeDimensions';

test('grand cherokee has commanding 2-row luxury SUV roof height, ground clearance, and forward-canting 7-slot nose', () => {
  const roofPeak = evalCherokeeRoofCenterY(-0.36);
  assert.ok(roofPeak > 1.70 && roofPeak < 1.78, `roofPeak=${roofPeak} should be commanding SUV height ~1.72m`);
  assert.ok(CHEROKEE_SPECS.rockerY > 0.21, 'SUV ground clearance should exceed 21cm');

  // Iconic WL forward-canting 7-slot grille upper brow protrudes ahead of lower approach chin
  const zBrow = evalCherokeeFrontNoseZ(0.76);
  const zChin = evalCherokeeFrontNoseZ(0.08);
  assert.ok(zBrow > zChin + 0.04, `7-slot grille brow (${zBrow}) should cant forward over approach chin (${zChin})`);

  // Greenhouse narrows cleanly upward from beltline to floating roof
  const ghBot = evalCherokeeGreenhouseSidePoint(-0.2, 0.0);
  const ghTop = evalCherokeeGreenhouseSidePoint(-0.2, 1.0);
  assert.ok(ghTop.x < ghBot.x - 0.14, 'greenhouse should tumble inward gracefully to floating roof');
  assert.ok(ghTop.y > ghBot.y + 0.52, 'SUV greenhouse glass should have generous vertical height');
});

test('grand cherokee has 4 symmetrical SUV doors clearing both wheel arches', () => {
  assert.equal(CHEROKEE_DOOR_SPECS.length, 4);
  const frontEdgeOfFrontDoor = CHEROKEE_SPECS.doorFrontZStart;
  const frontArchRear = CHEROKEE_SPECS.frontAxleZ - CHEROKEE_SPECS.frontArchRadius;
  assert.ok(
    frontEdgeOfFrontDoor < frontArchRear - 0.08,
    `front door (${frontEdgeOfFrontDoor}) must clear front arch (${frontArchRear})`,
  );

  const rearEdgeOfRearDoor = CHEROKEE_SPECS.doorRearZEnd;
  const rearArchFront = CHEROKEE_SPECS.rearAxleZ + CHEROKEE_SPECS.rearArchRadius;
  assert.ok(
    rearEdgeOfRearDoor > rearArchFront + 0.04,
    `rear door (${rearEdgeOfRearDoor}) must clear rear arch (${rearArchFront})`,
  );

  const fl = CHEROKEE_DOOR_SPECS.find((d) => d.id === 'frontLeft')!;
  const fr = CHEROKEE_DOOR_SPECS.find((d) => d.id === 'frontRight')!;
  assert.equal(fl.hingeX, -fr.hingeX);
  assert.equal(fl.hingeZ, fr.hingeZ);
});

test('grand cherokee yToBodyV is an exact inverse of evalCherokeeBodySidePoint height', () => {
  for (const z of [-2.0, -1.44, -0.5, 0.4, 1.48, 2.0]) {
    for (const v of [0.05, 0.25, 0.55, 0.74, 0.88, 0.98]) {
      const p = evalCherokeeBodySidePoint(z, v);
      const recovered = cherokeeYToBodyV(z, p.y);
      assert.ok(
        Math.abs(recovered - v) < 1e-4,
        `cherokeeYToBodyV(${z}, ${p.y}) returned ${recovered}, expected ${v}`,
      );
    }
  }
});

test('grand cherokee front and rear wraps stitch seamlessly with G1 flare decay and wheels touch y=0', () => {
  for (const v of [0.1, 0.4, 0.7, 0.95]) {
    const fSide = evalCherokeeBodySidePoint(CHEROKEE_SPECS.zFrontWrap, v);
    const fWrap = evalCherokeeFrontHorseshoe(1.0, v, CHEROKEE_SPECS.zFrontWrap);
    assert.ok(Math.abs(fSide.x - fWrap.x) < 1e-4);
    assert.ok(Math.abs(fSide.y - fWrap.y) < 1e-4);
    assert.ok(Math.abs(CHEROKEE_SPECS.zFrontWrap - fWrap.z) < 1e-4);

    const rSide = evalCherokeeBodySidePoint(CHEROKEE_SPECS.zRearWrap, v);
    const rWrap = evalCherokeeRearHorseshoe(1.0, v, CHEROKEE_SPECS.zRearWrap);
    assert.ok(Math.abs(rSide.x - rWrap.x) < 1e-4);
    assert.ok(Math.abs(rSide.y - rWrap.y) < 1e-4);
    assert.ok(Math.abs(CHEROKEE_SPECS.zRearWrap - rWrap.z) < 1e-4);
  }

  // Exact zero fender flare bulge at wrap boundaries for G1 seamless join
  assert.equal(evalCherokeeFenderFlare(CHEROKEE_SPECS.zFrontWrap, 0.55), 0);
  assert.equal(evalCherokeeFenderFlare(CHEROKEE_SPECS.zRearWrap, 0.55), 0);

  // All 4 SUV tires touch ground plane y = 0 cleanly
  assert.equal(CHEROKEE_WHEEL_SPECS.length, 4);
  for (const w of CHEROKEE_WHEEL_SPECS) {
    assert.ok(Math.abs(w.y - w.radius) < 1e-6, `${w.id} should sit flush on y=0`);
  }
});

test('trackhawk SRT has wider street-track tires and flush ground contact', async () => {
  const { TRACKHAWK_WHEEL_SPECS, TRACKHAWK_STANCE_DROP } = await import('./cherokeeDimensions');
  assert.equal(TRACKHAWK_WHEEL_SPECS.length, 4);
  assert.ok(TRACKHAWK_STANCE_DROP >= 0.02, 'Trackhawk should sit lower than Summit');
  for (let i = 0; i < 4; i++) {
    const tw = TRACKHAWK_WHEEL_SPECS[i];
    const sw = CHEROKEE_WHEEL_SPECS[i];
    assert.ok(Math.abs(tw.y - tw.radius) < 1e-6, `${tw.id} should sit flush on y=0`);
    assert.ok(tw.width > sw.width, `${tw.id} should run wider Trackhawk performance tires`);
    assert.ok(tw.rimRadius > sw.rimRadius, `${tw.id} should run larger low-profile performance rims`);
  }
});

