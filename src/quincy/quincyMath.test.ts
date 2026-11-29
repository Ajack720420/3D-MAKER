import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildArrowMeshData,
  buildBowLimbsMeshData,
  buildBowRiserMeshData,
  buildBowstringMeshData,
  buildQuincyCrossMeshData,
  buildVollstandigHaloMeshData,
  buildVollstandigWingsMeshData,
  getBowNockTips,
} from './quincyMath';
import {
  createDefaultQuincyConfig,
  parseQuincyConfigJson,
  QUINCY_ARCHETYPE_PRESETS,
  QUINCY_STARTER_TEMPLATES,
  QuincyArrowStyle,
  QuincyBowArchetype,
  QuincyCrossStyle,
  QuincyWingStyle,
  resolveQuincyParams,
} from './quincyTypes';

function assertValidMeshData(
  mesh: { positions: Float32Array; normals: Float32Array; uvs: Float32Array; indices: Uint32Array },
  label: string,
) {
  assert.ok(mesh.positions.length >= 9, `${label}: expected >= 3 vertices`);
  assert.ok(mesh.indices.length >= 3, `${label}: expected >= 1 triangle`);
  assert.equal(mesh.positions.length, mesh.normals.length, `${label}: normals length matches positions`);
  assert.equal((mesh.positions.length / 3) * 2, mesh.uvs.length, `${label}: uvs length matches vertices`);
  for (let i = 0; i < mesh.positions.length; i++) {
    assert.ok(Number.isFinite(mesh.positions[i]), `${label}: finite position at ${i}`);
  }
  for (let i = 0; i < mesh.normals.length; i++) {
    assert.ok(Number.isFinite(mesh.normals[i]), `${label}: finite normal at ${i}`);
  }
  const vertCount = mesh.positions.length / 3;
  for (let i = 0; i < mesh.indices.length; i++) {
    assert.ok(mesh.indices[i] < vertCount, `${label}: index in bounds`);
  }
}

test('all 8 Quincy bow archetypes produce valid finite MeshData centered around grip (0,0,0)', () => {
  const archetypes = Object.keys(QUINCY_ARCHETYPE_PRESETS) as QuincyBowArchetype[];
  assert.equal(archetypes.length, 8);

  for (const arch of archetypes) {
    const cfg = createDefaultQuincyConfig();
    cfg.forms.base.archetype = arch;
    cfg.forms.base.bow = { ...QUINCY_ARCHETYPE_PRESETS[arch].bow };
    const resolved = resolveQuincyParams(cfg, 'base');

    const limbs = buildBowLimbsMeshData(resolved);
    const riser = buildBowRiserMeshData(resolved);
    const bowstring = buildBowstringMeshData(resolved);

    assertValidMeshData(limbs, `limbs:${arch}`);
    assertValidMeshData(riser.grip, `grip:${arch}`);
    assertValidMeshData(riser.frame, `frame:${arch}`);
    assertValidMeshData(bowstring, `bowstring:${arch}`);

    // Grip center should stay tightly anchored near X = 0
    let minX = Infinity;
    let maxX = -Infinity;
    for (let i = 0; i < riser.grip.positions.length; i += 3) {
      minX = Math.min(minX, riser.grip.positions[i]);
      maxX = Math.max(maxX, riser.grip.positions[i]);
    }
    assert.ok(Math.abs((minX + maxX) * 0.5) < 0.01, `grip X center near 0 for ${arch}`);
  }
});

test('all 5 arrow styles including Licht Regen (5x) and Seele Schneider generate valid meshes and respond to drawPull', () => {
  const styles: QuincyArrowStyle[] = ['heilig_pfeil', 'broadhead', 'licht_regen', 'seele_schneider', 'lance'];

  let singleTris = 0;
  let lichtTris = 0;

  for (const style of styles) {
    const cfg = createDefaultQuincyConfig();
    cfg.forms.base.arrowStyle = style;
    const rLow = resolveQuincyParams(cfg, 'base');
    const arrowLow = buildArrowMeshData(rLow);
    assert.ok(arrowLow, `expected mesh for arrow ${style}`);
    assertValidMeshData(arrowLow, `arrow:${style}`);

    if (style === 'heilig_pfeil') singleTris = arrowLow.indices.length / 3;
    if (style === 'licht_regen') lichtTris = arrowLow.indices.length / 3;

    // Pulling bowstring further back shifts arrow nock along -Z
    cfg.forms.base.bow.drawPull = 0.58;
    const rHigh = resolveQuincyParams(cfg, 'base');
    const arrowHigh = buildArrowMeshData(rHigh)!;
    const minZLow = Math.min(...Array.from(arrowLow.positions).filter((_, idx) => idx % 3 === 2));
    const minZHigh = Math.min(...Array.from(arrowHigh.positions).filter((_, idx) => idx % 3 === 2));
    assert.ok(minZHigh < minZLow - 0.12, `${style}: higher drawPull moves arrow back along -Z`);
  }

  assert.ok(lichtTris >= singleTris * 4, 'Licht Regen should contain 5 fanned arrows');
});

test('Quincy Cross emblems, Vollständig Heiligenschein halo, and all 4 Wing styles generate valid geometry', () => {
  const crosses: QuincyCrossStyle[] = ['classic_cross', 'pentacle', 'sternritter_hex', 'maltese', 'sunburst'];
  for (const style of crosses) {
    const mesh = buildQuincyCrossMeshData(style, 0.1, 0.02);
    assert.ok(mesh, `cross:${style} should exist`);
    assertValidMeshData(mesh, `cross:${style}`);
  }
  assert.equal(buildQuincyCrossMeshData('none', 0.1, 0.02), null);

  const wings: QuincyWingStyle[] = ['reishi_feathers', 'energy_blades', 'seraph_ribs', 'star_web'];
  for (const w of wings) {
    const cfg = createDefaultQuincyConfig();
    cfg.forms.vollstandig.modifiers.wingStyle = w;
    cfg.forms.vollstandig.modifiers.heiligenscheinHalo = true;
    const resolved = resolveQuincyParams(cfg, 'vollstandig');

    const haloMesh = buildVollstandigHaloMeshData(resolved);
    const wingMesh = buildVollstandigWingsMeshData(resolved);
    assert.ok(haloMesh, 'Vollständig halo should generate');
    assert.ok(wingMesh, `Vollständig wing:${w} should generate`);
    assertValidMeshData(haloMesh, `halo:${w}`);
    assertValidMeshData(wingMesh, `wing:${w}`);
  }
});

test('Base -> Vollständig Design Inheritance Rule locks theme until overridden and JSON round-trips cleanly', () => {
  const cfg = createDefaultQuincyConfig();
  cfg.baseTheme.colors.reishiGlow = '#f59e0b';
  cfg.baseTheme.riser.materialMode = 'physical';

  const vInherited = resolveQuincyParams(cfg, 'vollstandig');
  assert.equal(vInherited.inheritance.colorsInherited, true);
  assert.equal(vInherited.inheritance.riserInherited, true);
  assert.equal(vInherited.colors.reishiGlow, '#f59e0b');
  assert.equal(vInherited.riser.materialMode, 'physical');

  cfg.forms.vollstandig.colorOverride.enabled = true;
  cfg.forms.vollstandig.colorOverride.colors.reishiGlow = '#ef4444';
  const vOverridden = resolveQuincyParams(cfg, 'vollstandig');
  assert.equal(vOverridden.inheritance.colorsInherited, false);
  assert.equal(vOverridden.colors.reishiGlow, '#ef4444');

  // Round-trip JSON serialization
  const raw = JSON.stringify(cfg);
  const parsed = parseQuincyConfigJson(raw);
  assert.equal(parsed.name, cfg.name);
  assert.equal(parsed.weaponSystem, 'quincy');
  assert.equal(parsed.forms.vollstandig.colorOverride.colors.reishiGlow, '#ef4444');

  // Verify all starter templates resolve cleanly
  for (const [key, factory] of Object.entries(QUINCY_STARTER_TEMPLATES)) {
    const tCfg = factory();
    const rBase = resolveQuincyParams(tCfg, 'base');
    const rVol = resolveQuincyParams(tCfg, 'vollstandig');
    const tips = getBowNockTips(rBase);
    assert.ok(Number.isFinite(tips.upper.y) && Number.isFinite(tips.lower.y), `template:${key} valid nock tips`);
    assertValidMeshData(buildBowLimbsMeshData(rBase), `template-base:${key}`);
    assertValidMeshData(buildBowLimbsMeshData(rVol), `template-vollstandig:${key}`);
  }
});
