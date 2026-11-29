import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHARGER_DOOR_SPECS,
  CHARGER_SPECS,
  evalChargerBodySidePoint,
  evalChargerRoofCenterY,
  evalChargerRoofHalfWidth,
} from './chargerDimensions';
import {
  DPD_DECAL_SPANS,
  DPD_LIGHTBAR_SPEC,
  DPD_PUSH_BUMPER_SPEC,
  evalLightbarMountY,
  evalSideDecalZ,
  isLightbarWithinRoofBounds,
} from './policePursuitSpecs';

test('Detroit Police roof lightbar mounts cleanly above Charger roof crown and within roof rails', () => {
  const roofY = evalChargerRoofCenterY(DPD_LIGHTBAR_SPEC.zCenter);
  const mountY = evalLightbarMountY();
  assert.ok(mountY > roofY + 0.03, `Lightbar (${mountY}) must clear roof crown (${roofY})`);
  assert.ok(mountY < roofY + 0.09, 'Lightbar should be low-profile aero bar');
  assert.equal(isLightbarWithinRoofBounds(), true);
  assert.ok(DPD_LIGHTBAR_SPEC.halfWidth < evalChargerRoofHalfWidth(DPD_LIGHTBAR_SPEC.zCenter));
});

test('Setina PB400 push bumper stands clear ahead of Charger nose and clears hood brow', () => {
  assert.ok(
    DPD_PUSH_BUMPER_SPEC.frontFaceZ > CHARGER_SPECS.zFront + 0.09,
    'Push bumper must stand clearly proud of front nose',
  );
  assert.ok(
    DPD_PUSH_BUMPER_SPEC.mountBackZ < CHARGER_SPECS.zFront,
    'Push bumper brackets must anchor solidly inside bumper grille',
  );
  assert.ok(
    DPD_PUSH_BUMPER_SPEC.yTopTip < 0.76,
    'Push bumper top must clear forward-hinged hood nose lip',
  );
});

test('Door livery decal spans stay strictly within hinged door panels so decals move with doors', () => {
  const frontDoor = CHARGER_DOOR_SPECS.find((d) => d.id === 'frontLeft')!;
  const rearDoor = CHARGER_DOOR_SPECS.find((d) => d.id === 'rearLeft')!;

  assert.ok(DPD_DECAL_SPANS.frontDoor.zFront < frontDoor.zFront);
  assert.ok(DPD_DECAL_SPANS.frontDoor.zRear > frontDoor.zRear);
  assert.ok(DPD_DECAL_SPANS.rearDoor.zFront < rearDoor.zFront);
  assert.ok(DPD_DECAL_SPANS.rearDoor.zRear > rearDoor.zRear);
});

test('Side decal UV orientation points outward and reads left-to-right on BOTH driver and passenger sides', () => {
  const { zFront, zRear } = DPD_DECAL_SPANS.frontDoor;

  for (const side of [1, -1] as const) {
    const z0 = evalSideDecalZ(0, zFront, zRear, side);
    const z1 = evalSideDecalZ(1, zFront, zRear, side);
    const dz = z1 - z0; // tangent along +u
    // Cross product of tangent_u (0, 0, dz) with tangent_v (0, +1, 0) gives outward normal X = -dz
    const normalX = -dz;
    assert.ok(
      Math.sign(normalX) === side,
      `Side ${side} decal normalX (${normalX}) must point strictly outward toward viewer`,
    );

    // Confirm body surface evaluation stays valid across the full decal height
    const ptBot = evalChargerBodySidePoint(0.5 * (z0 + z1), DPD_DECAL_SPANS.frontDoor.vBot);
    const ptTop = evalChargerBodySidePoint(0.5 * (z0 + z1), DPD_DECAL_SPANS.frontDoor.vTop);
    assert.ok(ptTop.y > ptBot.y + 0.30, 'Door decal must span meaningful vertical height');
  }
});
