import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLADE_ARCHETYPE_PRESETS,
  BladeArchetype,
  createDefaultWeaponConfig,
  GuardShape,
  parseWeaponConfigJson,
  PommelAttachment,
  resolveWeaponParams,
  SecondaryBladeShape,
  STARTER_TEMPLATES,
} from './types';
import {
  buildBladeBandagesMeshData,
  buildBladeMeshData,
  buildDualConnectingChainMeshData,
  buildEnergyAuraMeshData,
  buildFloatingRingsData,
  buildGuardMeshData,
  buildHabakiMeshData,
  buildHiltFittingsMeshData,
  buildHiltMeshData,
  buildPommelAttachmentMeshData,
  computeWeaponMetrics,
  getPolearmLowerTailLength,
  MeshData,
  resolveEffectiveHiltStyle,
} from './proceduralMath';

function assertValidMesh(mesh: MeshData, label: string, requireNonEmpty = true) {
  if (requireNonEmpty) {
    assert.ok(mesh.positions.length > 0, `${label}: positions should not be empty`);
    assert.ok(mesh.indices.length > 0, `${label}: indices should not be empty`);
  }
  assert.equal(mesh.positions.length % 3, 0, `${label}: positions length divisible by 3`);
  assert.equal(mesh.normals.length, mesh.positions.length, `${label}: normals match positions`);
  assert.equal(mesh.uvs.length, (mesh.positions.length / 3) * 2, `${label}: uvs match vertex count`);
  assert.equal(mesh.indices.length % 3, 0, `${label}: indices divisible by 3`);

  const vertCount = mesh.positions.length / 3;
  for (let i = 0; i < mesh.positions.length; i++) {
    assert.ok(Number.isFinite(mesh.positions[i]), `${label}: finite position at ${i}`);
    assert.ok(Number.isFinite(mesh.normals[i]), `${label}: finite normal at ${i}`);
  }
  for (let i = 0; i < mesh.indices.length; i++) {
    assert.ok(mesh.indices[i] < vertCount, `${label}: index ${mesh.indices[i]} < ${vertCount}`);
  }
}

function computeSignedVolume(mesh: MeshData): number {
  let signedVolume = 0;
  for (let i = 0; i < mesh.indices.length; i += 3) {
    const i0 = mesh.indices[i] * 3;
    const i1 = mesh.indices[i + 1] * 3;
    const i2 = mesh.indices[i + 2] * 3;
    const ax = mesh.positions[i0], ay = mesh.positions[i0 + 1], az = mesh.positions[i0 + 2];
    const bx = mesh.positions[i1], by = mesh.positions[i1 + 1], bz = mesh.positions[i1 + 2];
    const cx = mesh.positions[i2], cy = mesh.positions[i2 + 1], cz = mesh.positions[i2 + 2];
    signedVolume +=
      (ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx)) / 6;
  }
  return signedVolume;
}

test('Design Inheritance Rule: Sealed theme changes propagate to Shikai and Bankai unless overridden', () => {
  const cfg = createDefaultWeaponConfig();
  cfg.baseTheme.colors.hiltWrap = '#0f766e';
  cfg.baseTheme.hilt.wrapPattern = 'hex_scales';
  cfg.baseTheme.hilt.pommelAttachment = 'ofuda_chain';
  cfg.baseTheme.surface.bladePattern = 'damascus';

  const shikai = resolveWeaponParams(cfg, 'shikai');
  assert.equal(shikai.inheritance.colorsInherited, true);
  assert.equal(shikai.inheritance.hiltInherited, true);
  assert.equal(shikai.inheritance.surfaceInherited, true);
  assert.equal(shikai.colors.hiltWrap, '#0f766e');
  assert.equal(shikai.hilt.wrapPattern, 'hex_scales');
  assert.equal(shikai.hilt.pommelAttachment, 'ofuda_chain');
  assert.equal(shikai.surface.bladePattern, 'damascus');

  cfg.states.bankai.hiltOverride.enabled = true;
  cfg.states.bankai.hiltOverride.params.wrapPattern = 'bandages';

  const bankai = resolveWeaponParams(cfg, 'bankai');
  assert.equal(bankai.inheritance.hiltInherited, false);
  assert.equal(bankai.hilt.wrapPattern, 'bandages');
  assert.equal(bankai.inheritance.colorsInherited, true);
  assert.equal(bankai.colors.hiltWrap, '#0f766e');
});

test('Hilt pivot is strictly centered at origin (0,0,0) across all states and handle styles', () => {
  const cfg = createDefaultWeaponConfig();
  for (const state of ['sealed', 'shikai', 'bankai'] as const) {
    const resolved = resolveWeaponParams(cfg, state);
    const hiltMesh = buildHiltMeshData(resolved);
    assertValidMesh(hiltMesh, `hilt-${state}`);

    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 1; i < hiltMesh.positions.length; i += 3) {
      if (hiltMesh.positions[i] < minY) minY = hiltMesh.positions[i];
      if (hiltMesh.positions[i] > maxY) maxY = hiltMesh.positions[i];
    }
    const centerY = (minY + maxY) * 0.5;
    assert.ok(Math.abs(centerY) < 1e-4, `${state} hilt centerY (${centerY}) should be 0`);
  }

  // Verify weapon-appropriate auto handle resolution
  assert.equal(resolveEffectiveHiltStyle({ archetype: 'scythe', hilt: { hiltStyle: 'auto' } }), 'polearm_staff');
  assert.equal(resolveEffectiveHiltStyle({ archetype: 'naginata', hilt: { hiltStyle: 'auto' } }), 'polearm_staff');
  assert.equal(resolveEffectiveHiltStyle({ archetype: 'twin_scythe', hilt: { hiltStyle: 'auto' } }), 'combat_rod');
  assert.equal(resolveEffectiveHiltStyle({ archetype: 'double_blade', hilt: { hiltStyle: 'auto' } }), 'twin_staff');
  assert.equal(resolveEffectiveHiltStyle({ archetype: 'katana', hilt: { hiltStyle: 'auto' } }), 'katana_tsuka');
  assert.ok(getPolearmLowerTailLength({ archetype: 'scythe', hilt: { length: 0.32, hiltStyle: 'auto' } }) >= 0.25);
});

test('Twin-Pronged Spear is strictly dead-center symmetrical on Z=0 across all shapes and split heights', () => {
  const shapes: SecondaryBladeShape[] = ['straight', 'curved', 'hooked', 'barbed'];
  for (const shape of shapes) {
    const cfg = createDefaultWeaponConfig();
    cfg.activeState = 'shikai';
    cfg.states.shikai.archetype = 'twin_prong';
    cfg.states.shikai.blade = {
      ...BLADE_ARCHETYPE_PRESETS.twin_prong.blade,
      secondaryShape: shape,
      secondaryPosition: 0.34,
      secondaryAngle: 35,
      secondaryLength: 0.72,
    };
    const resolved = resolveWeaponParams(cfg, 'shikai');
    const mesh = buildBladeMeshData(resolved);
    assertValidMesh(mesh, `twin_prong-${shape}`);
    assert.ok(computeSignedVolume(mesh) > 0, `twin_prong-${shape} must be outward CCW`);

    let minZ = Infinity;
    let maxZ = -Infinity;
    for (let i = 2; i < mesh.positions.length; i += 3) {
      if (mesh.positions[i] < minZ) minZ = mesh.positions[i];
      if (mesh.positions[i] > maxZ) maxZ = mesh.positions[i];
    }
    const zMid = (minZ + maxZ) * 0.5;
    assert.ok(
      Math.abs(zMid) < 0.005,
      `twin_prong-${shape} must be centered at Z=0 (minZ=${minZ.toFixed(4)}, maxZ=${maxZ.toFixed(4)}, mid=${zMid.toFixed(4)})`,
    );
  }
});

test('Secondary blade controls (position, length, angle, width, shape) work cleanly on branched, hooked, scythe, twin_scythe, naginata', () => {
  const multiPartTypes: BladeArchetype[] = ['branched', 'hooked', 'twin_prong', 'scythe', 'twin_scythe', 'naginata'];
  const shapes: SecondaryBladeShape[] = ['straight', 'curved', 'hooked', 'barbed'];

  for (const archetype of multiPartTypes) {
    for (const shape of shapes) {
      const cfg = createDefaultWeaponConfig();
      cfg.activeState = 'shikai';
      cfg.states.shikai.archetype = archetype;
      cfg.states.shikai.blade = {
        ...BLADE_ARCHETYPE_PRESETS[archetype].blade,
        secondaryShape: shape,
        secondaryPosition: 0.58,
        secondaryLength: 0.56,
        secondaryAngle: 28,
        secondaryWidth: 1.15,
      };
      const resolved = resolveWeaponParams(cfg, 'shikai');
      const mesh = buildBladeMeshData(resolved);
      assertValidMesh(mesh, `${archetype}-${shape}`);
      const vol = computeSignedVolume(mesh);
      assert.ok(vol > 0, `${archetype}-${shape} signed volume (${vol.toExponential(3)}) must be > 0`);
    }
  }
});

test('All 12 blade archetypes generate valid, finite, non-empty outward-CCW procedural meshes', () => {
  const archetypes = Object.keys(BLADE_ARCHETYPE_PRESETS) as BladeArchetype[];
  assert.equal(archetypes.length, 12);

  for (const archetype of archetypes) {
    const cfg = createDefaultWeaponConfig();
    cfg.activeState = 'shikai';
    cfg.states.shikai.archetype = archetype;
    cfg.states.shikai.blade = { ...BLADE_ARCHETYPE_PRESETS[archetype].blade };

    const resolved = resolveWeaponParams(cfg, 'shikai');
    const blade = buildBladeMeshData(resolved);
    assertValidMesh(blade, `blade-${archetype}`);
    const vol = computeSignedVolume(blade);
    assert.ok(vol > 0, `blade-${archetype} signed volume (${vol.toExponential(3)}) must be > 0 (outward CCW)`);

    // Verify weapon-appropriate fittings also have outward CCW normals
    const fittings = buildHiltFittingsMeshData(resolved);
    assertValidMesh(fittings, `fittings-${archetype}`);
    assert.ok(computeSignedVolume(fittings) > 0, `fittings-${archetype} must be outward CCW`);
  }
});

test('All 10 guard shapes and 9 pommel attachments generate valid outward-CCW meshes', () => {
  const cfg = STARTER_TEMPLATES.kazeshini();
  cfg.activeState = 'bankai';
  const resolved = resolveWeaponParams(cfg, 'bankai');
  const swordResolved = {
    ...resolved,
    archetype: 'katana' as BladeArchetype,
    hilt: { ...resolved.hilt, hiltStyle: 'katana_tsuka' as const },
  };

  const guardShapes: GuardShape[] = [
    'none',
    'round',
    'octagonal',
    'cross',
    'spiked',
    'crescent',
    'diamond',
    'petal',
    'winged',
    'swirl',
  ];

  for (const shape of guardShapes) {
    const testParams = { ...swordResolved, guard: { ...swordResolved.guard, shape } };
    const guardMesh = buildGuardMeshData(testParams);
    assertValidMesh(guardMesh, `guard-${shape}`, shape !== 'none');
    if (shape === 'none') {
      assert.equal(guardMesh.positions.length, 0);
    } else {
      const vol = computeSignedVolume(guardMesh);
      assert.ok(vol > 0, `guard-${shape} signed volume (${vol.toExponential(3)}) must be > 0`);
    }
  }

  const pommelTypes: PommelAttachment[] = [
    'none',
    'ring',
    'chain',
    'tassel',
    'ofuda_chain',
    'double_tassel',
    'pommel_spike',
    'crescent_tail',
    'weighted_orb',
  ];

  for (const att of pommelTypes) {
    const testParams = {
      ...swordResolved,
      hilt: { ...swordResolved.hilt, pommelAttachment: att },
      modifiers: { ...swordResolved.modifiers, chainAttachments: false },
    };
    const bundle = buildPommelAttachmentMeshData(testParams);
    assertValidMesh(bundle.metalMesh, `pommel-metal-${att}`, false);
    assertValidMesh(bundle.clothMesh, `pommel-cloth-${att}`, false);
    assertValidMesh(bundle.ofudaMesh, `pommel-ofuda-${att}`, false);
    assertValidMesh(bundle.glowOrbMesh, `pommel-orb-${att}`, false);

    if (att === 'ofuda_chain') {
      assert.ok(bundle.ofudaMesh.positions.length > 0, 'ofuda_chain should emit talisman cards');
      assert.ok(bundle.metalMesh.positions.length > 0, 'ofuda_chain should emit chain links');
    } else if (att === 'weighted_orb') {
      assert.ok(bundle.glowOrbMesh.positions.length > 0, 'weighted_orb should emit spirit orb');
      assert.ok(computeSignedVolume(bundle.glowOrbMesh) > 0, 'weighted_orb sphere must be outward CCW');
    } else if (att === 'double_tassel') {
      assert.ok(bundle.clothMesh.positions.length > 0, 'double_tassel should emit twin cloth streamers');
    } else if (att === 'pommel_spike' || att === 'crescent_tail') {
      assert.ok(bundle.metalMesh.positions.length > 0, `${att} should emit metal finial`);
    }
  }

  const bridge = buildDualConnectingChainMeshData(
    { x: 0.04, y: -0.2, z: 0.35 },
    { x: -0.04, y: -0.2, z: -0.35 },
    0.32,
    true,
  );
  assertValidMesh(bridge.metalMesh, 'dual-connecting-chain');
  assertValidMesh(bridge.ofudaMesh, 'dual-connecting-ofuda');
  assert.ok(computeSignedVolume(bridge.metalMesh) > 0, 'connecting chain links must be outward CCW');
  assert.ok(computeSignedVolume(bridge.ofudaMesh) > 0, 'ofuda cards must be outward CCW');

  const habaki = buildHabakiMeshData(swordResolved);
  const fittings = buildHiltFittingsMeshData(resolved);
  const bandages = buildBladeBandagesMeshData({
    ...resolved,
    modifiers: { ...resolved.modifiers, bladeBandages: true },
  });
  const aura = buildEnergyAuraMeshData(resolved);
  const rings = buildFloatingRingsData(resolved);

  assertValidMesh(habaki, 'habaki');
  assertValidMesh(fittings, 'fittings');
  assertValidMesh(bandages, 'bandages');
  assertValidMesh(aura, 'aura');
  assert.equal(rings.length, resolved.modifiers.floatingRings);
  rings.forEach((r, idx) => {
    assertValidMesh(r.mesh, `ring-${idx}`);
    assert.ok(computeSignedVolume(r.mesh) > 0, `floating-ring-${idx} must be outward CCW`);
  });

  const metrics = computeWeaponMetrics(resolved, [
    buildBladeMeshData(resolved),
    buildHiltMeshData(resolved),
    fittings,
  ]);
  assert.ok(metrics.totalLengthMeters > 1.8, 'Bankai polearm Scythe should exceed 1.8m');
  assert.ok(metrics.triangleCount > 300, 'Should have meaningful triangle count');
});

test('All 6 starter templates build cleanly and round-trip through weaponConfig JSON', () => {
  const keys = Object.keys(STARTER_TEMPLATES);
  assert.equal(keys.length, 6);

  for (const key of keys) {
    const original = STARTER_TEMPLATES[key]();
    const serialized = JSON.stringify(original, null, 2);
    const parsed = parseWeaponConfigJson(serialized);

    assert.equal(parsed.name, original.name);
    assert.deepEqual(parsed.pivotOrigin, [0, 0, 0]);
    assert.equal(parsed.states.shikai.archetype, original.states.shikai.archetype);
    assert.equal(parsed.baseTheme.surface.bladePattern, original.baseTheme.surface.bladePattern);
  }
});
