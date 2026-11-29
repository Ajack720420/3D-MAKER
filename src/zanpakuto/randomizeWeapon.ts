import {
  BLADE_ARCHETYPE_PRESETS,
  BladeArchetype,
  BladePattern,
  createDefaultWeaponConfig,
  GuardShape,
  HamonPattern,
  PommelAttachment,
  SecondaryBladeShape,
  WeaponColors,
  WeaponConfig,
  WrapPattern,
} from './types';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)];
}

function range(rng: () => number, min: number, max: number, decimals = 3): number {
  const val = min + rng() * (max - min);
  const p = Math.pow(10, decimals);
  return Math.round(val * p) / p;
}

interface CuratedZanpakutoTheme {
  label: string;
  colors: WeaponColors;
  patterns: BladePattern[];
  hamons: HamonPattern[];
  wraps: WrapPattern[];
  guards: GuardShape[];
  pommels: PommelAttachment[];
  prefixes: string[];
}

const CURATED_THEMES: CuratedZanpakutoTheme[] = [
  {
    label: 'Kurogane Crimson',
    colors: {
      bladeSteel: '#d8dee9',
      edgeGlow: '#ef4444',
      guardMetal: '#222631',
      hiltWrap: '#991b1b',
      samegawa: '#111318',
    },
    patterns: ['two_tone', 'clean', 'damascus'],
    hamons: ['flame', 'wavy', 'sawtooth'],
    wraps: ['diamond', 'bandages', 'chain_wrap'],
    guards: ['spiked', 'cross', 'octagonal', 'swirl'],
    pommels: ['chain', 'tassel', 'crescent_tail'],
    prefixes: ['Kuro', 'Aka', 'Guren', 'Beni', 'Enma'],
  },
  {
    label: 'Hyorin Frost',
    colors: {
      bladeSteel: '#e6f2ff',
      edgeGlow: '#38bdf8',
      guardMetal: '#b8d4ee',
      hiltWrap: '#1e3a5f',
      samegawa: '#f1f5f9',
    },
    patterns: ['clean', 'damascus', 'runes'],
    hamons: ['wavy', 'straight'],
    wraps: ['diamond', 'spiral_rib', 'cord_rings'],
    guards: ['petal', 'diamond', 'crescent', 'winged'],
    pommels: ['chain', 'crescent_tail', 'weighted_orb'],
    prefixes: ['Hyo', 'Shiro', 'Yuki', 'Ao', 'Sui'],
  },
  {
    label: 'Imperial Gold',
    colors: {
      bladeSteel: '#eef2f6',
      edgeGlow: '#f59e0b',
      guardMetal: '#d4af37',
      hiltWrap: '#1f2937',
      samegawa: '#f8fafc',
    },
    patterns: ['clean', 'runes', 'damascus'],
    hamons: ['straight', 'flame', 'wavy'],
    wraps: ['diamond', 'hex_scales', 'leather'],
    guards: ['petal', 'octagonal', 'winged', 'round'],
    pommels: ['tassel', 'double_tassel', 'ring'],
    prefixes: ['Kin', 'Ten', 'Ogon', 'Kou', 'Rai'],
  },
  {
    label: 'Void Violet',
    colors: {
      bladeSteel: '#272b38',
      edgeGlow: '#a855f7',
      guardMetal: '#c4b5fd',
      hiltWrap: '#18181b',
      samegawa: '#581c87',
    },
    patterns: ['cracked', 'two_tone', 'runes'],
    hamons: ['flame', 'sawtooth', 'wavy'],
    wraps: ['bandages', 'spiral_rib', 'chain_wrap'],
    guards: ['crescent', 'spiked', 'swirl', 'diamond'],
    pommels: ['ofuda_chain', 'weighted_orb', 'chain'],
    prefixes: ['Yami', 'Murasaki', 'Kage', 'Yoru', 'Mugen'],
  },
  {
    label: 'Venom Jade',
    colors: {
      bladeSteel: '#cfd8d3',
      edgeGlow: '#10b981',
      guardMetal: '#1f2d28',
      hiltWrap: '#064e3b',
      samegawa: '#d1fae5',
    },
    patterns: ['segmented', 'striped', 'damascus'],
    hamons: ['sawtooth', 'wavy'],
    wraps: ['hex_scales', 'diamond', 'cord_rings'],
    guards: ['spiked', 'winged', 'octagonal', 'swirl'],
    pommels: ['pommel_spike', 'ring', 'ofuda_chain'],
    prefixes: ['Midori', 'Doku', 'Kaze', 'Ryu', 'Haku'],
  },
  {
    label: 'Ashen Berserker',
    colors: {
      bladeSteel: '#9ea7b4',
      edgeGlow: '#f97316',
      guardMetal: '#7c5c32',
      hiltWrap: '#e5e0d5',
      samegawa: '#27272a',
    },
    patterns: ['cracked', 'clean', 'two_tone'],
    hamons: ['sawtooth', 'flame', 'none'],
    wraps: ['bandages', 'leather', 'chain_wrap'],
    guards: ['spiked', 'octagonal', 'none'],
    pommels: ['ring', 'chain', 'pommel_spike'],
    prefixes: ['Noza', 'Oni', 'Arashi', 'Tetsu', 'Gou'],
  },
  {
    label: 'Sakura Steel',
    colors: {
      bladeSteel: '#edf1f7',
      edgeGlow: '#f472b6',
      guardMetal: '#c8a96e',
      hiltWrap: '#831843',
      samegawa: '#fdf2f8',
    },
    patterns: ['clean', 'damascus', 'runes'],
    hamons: ['wavy', 'flame'],
    wraps: ['diamond', 'cord_rings', 'leather'],
    guards: ['petal', 'round', 'swirl'],
    pommels: ['double_tassel', 'tassel', 'ring'],
    prefixes: ['Sakura', 'Hana', 'Sen', 'Tsubaki', 'Kurenai'],
  },
  {
    label: 'Obsidian Eclipse',
    colors: {
      bladeSteel: '#1b1f29',
      edgeGlow: '#38bdf8',
      guardMetal: '#e2e8f0',
      hiltWrap: '#0f172a',
      samegawa: '#e2e8f0',
    },
    patterns: ['two_tone', 'cracked', 'striped'],
    hamons: ['straight', 'flame', 'sawtooth'],
    wraps: ['bandages', 'diamond', 'spiral_rib'],
    guards: ['cross', 'diamond', 'crescent'],
    pommels: ['chain', 'crescent_tail', 'ofuda_chain'],
    prefixes: ['Zan', 'Gekka', 'Tsuki', 'Koku', 'Sora'],
  },
];

const SUFFIXES = [
  'maru',
  'gami',
  'kaze',
  'tsuki',
  'kiri',
  'ryu',
  'ken',
  'hana',
  'giba',
  'tachi',
  'zetsu',
  'shini',
];

const SEALED_ARCHETYPES: BladeArchetype[] = ['katana', 'nodachi', 'scimitar', 'katana'];

const SHIKAI_ARCS: Array<{
  shikai: BladeArchetype;
  bankai: BladeArchetype;
  preferNoGuardInShikai?: boolean;
  preferDualInShikai?: boolean;
  preferDualInBankai?: boolean;
}> = [
  { shikai: 'cleaver', bankai: 'nodachi', preferNoGuardInShikai: true },
  { shikai: 'scythe', bankai: 'twin_scythe' },
  { shikai: 'twin_scythe', bankai: 'twin_scythe', preferDualInBankai: true },
  { shikai: 'naginata', bankai: 'double_blade' },
  { shikai: 'hooked', bankai: 'branched' },
  { shikai: 'branched', bankai: 'twin_prong' },
  { shikai: 'twin_prong', bankai: 'double_blade' },
  { shikai: 'jagged', bankai: 'cleaver', preferNoGuardInShikai: true },
  { shikai: 'scimitar', bankai: 'scimitar', preferDualInShikai: true, preferDualInBankai: true },
  { shikai: 'double_blade', bankai: 'twin_scythe' },
  { shikai: 'nodachi', bankai: 'cleaver' },
];

const SECONDARY_SHAPES: SecondaryBladeShape[] = ['straight', 'curved', 'hooked', 'barbed'];

function jitterBladeParams(
  rng: () => number,
  archetype: BladeArchetype,
  scaleBoost = 1.0,
) {
  const base = { ...BLADE_ARCHETYPE_PRESETS[archetype].blade };
  base.length = Math.min(2.45, Math.max(0.65, Number((base.length * range(rng, 0.92, 1.12, 3) * scaleBoost).toFixed(2))));
  base.width = Math.min(0.28, Math.max(0.032, Number((base.width * range(rng, 0.88, 1.15, 3)).toFixed(3))));
  base.thickness = Math.min(0.036, Math.max(0.007, Number((base.thickness * range(rng, 0.9, 1.15, 3)).toFixed(3))));
  base.curvature = Number((base.curvature + range(rng, -0.025, 0.035, 3)).toFixed(3));
  base.secondaryShape = pick(rng, SECONDARY_SHAPES);
  base.secondaryPosition = Number(
    Math.min(0.82, Math.max(0.22, base.secondaryPosition + range(rng, -0.08, 0.08, 2))).toFixed(2),
  );
  base.secondaryLength = Number(
    Math.min(0.82, Math.max(0.28, base.secondaryLength * range(rng, 0.88, 1.14, 2))).toFixed(2),
  );
  base.secondaryAngle = Math.round(
    Math.min(58, Math.max(-42, base.secondaryAngle + range(rng, -12, 12, 1))),
  );
  base.secondaryWidth = Number(range(rng, 0.82, 1.25, 2).toFixed(2));
  return base;
}

/**
 * Generates a cohesive, Bleach-authentic procedural Zanpakuto configuration across
 * Sealed, Shikai, and Bankai states while preserving the Design Inheritance Rule.
 */
export function generateRandomZanpakuto(seedInput?: number): WeaponConfig {
  const seed = seedInput ?? Math.floor(Math.random() * 899999 + 100000);
  const rng = mulberry32(seed);

  const theme = pick(rng, CURATED_THEMES);
  const arc = pick(rng, SHIKAI_ARCS);
  const sealedArch = pick(rng, SEALED_ARCHETYPES);

  const cfg = createDefaultWeaponConfig();
  cfg.seed = seed;
  cfg.name = `${pick(rng, theme.prefixes)}${pick(rng, SUFFIXES)}`;

  const guardShape = pick(rng, theme.guards);
  const wrapPattern = pick(rng, theme.wraps);
  const pommelAttachment = pick(rng, theme.pommels);
  const bladePattern = pick(rng, theme.patterns);
  const hamonPattern = pick(rng, theme.hamons);

  cfg.baseTheme = {
    colors: { ...theme.colors },
    guard: {
      shape: guardShape === 'none' ? 'octagonal' : guardShape,
      scale: range(rng, 0.9, 1.28, 2),
      thickness: range(rng, 0.008, 0.015, 3),
    },
    hilt: {
      length: range(rng, 0.27, 0.36, 2),
      curve: range(rng, 0.0, 0.022, 3),
      wrapPattern,
      pommelAttachment,
      hiltStyle: 'auto',
    },
    surface: {
      chipDensity: arc.shikai === 'jagged' ? range(rng, 0.45, 0.78, 2) : range(rng, 0.04, 0.24, 2),
      chipDepth: arc.shikai === 'jagged' ? range(rng, 0.4, 0.75, 2) : range(rng, 0.08, 0.28, 2),
      battleScratches: range(rng, 0.14, 0.45, 2),
      hamonPattern,
      bladePattern,
    },
  };

  // Sealed form
  cfg.states.sealed.archetype = sealedArch;
  cfg.states.sealed.blade = jitterBladeParams(rng, sealedArch, 1.0);

  // Shikai form — bold silhouette evolution while inheriting base colors & hilt
  cfg.states.shikai.archetype = arc.shikai;
  cfg.states.shikai.blade = jitterBladeParams(rng, arc.shikai, 1.04);
  cfg.states.shikai.guardOverride = {
    enabled: Boolean(arc.preferNoGuardInShikai),
    params: {
      ...cfg.baseTheme.guard,
      shape: arc.preferNoGuardInShikai ? 'none' : pick(rng, theme.guards),
      scale: range(rng, 1.05, 1.4, 2),
    },
  };
  cfg.states.shikai.hiltOverride = { enabled: false, params: { ...cfg.baseTheme.hilt } };
  cfg.states.shikai.colorOverride = { enabled: false, colors: { ...cfg.baseTheme.colors } };
  cfg.states.shikai.surfaceOverride = { enabled: false, params: { ...cfg.baseTheme.surface } };
  cfg.states.shikai.modifiers = {
    dualWield: Boolean(arc.preferDualInShikai),
    floatingRings: rng() > 0.62 ? Math.floor(range(rng, 1, 3, 0)) : 0,
    ringRadius: range(rng, 0.2, 0.34, 2),
    energyAuraEdge: rng() > 0.45,
    auraIntensity: range(rng, 0.55, 0.95, 2),
    bladeBandages: arc.shikai === 'cleaver' || arc.shikai === 'jagged' ? rng() > 0.35 : rng() > 0.78,
    chainAttachments: rng() > 0.55,
    chainLength: range(rng, 0.38, 0.72, 2),
    scaleMultiplier: range(rng, 1.04, 1.18, 2),
  };

  // Bankai form — dramatic ultimate release while keeping Sealed identity recognizable
  cfg.states.bankai.archetype = arc.bankai;
  cfg.states.bankai.blade = jitterBladeParams(rng, arc.bankai, 1.12);
  cfg.states.bankai.guardOverride = {
    enabled: rng() > 0.55,
    params: {
      ...cfg.baseTheme.guard,
      shape: pick(rng, ['winged', 'spiked', 'swirl', 'crescent', 'cross'] as GuardShape[]),
      scale: range(rng, 1.15, 1.5, 2),
    },
  };
  cfg.states.bankai.hiltOverride = { enabled: false, params: { ...cfg.baseTheme.hilt } };
  cfg.states.bankai.colorOverride = { enabled: false, colors: { ...cfg.baseTheme.colors } };
  cfg.states.bankai.surfaceOverride = { enabled: false, params: { ...cfg.baseTheme.surface } };
  cfg.states.bankai.modifiers = {
    dualWield: Boolean(arc.preferDualInBankai) || rng() > 0.72,
    floatingRings: Math.floor(range(rng, 2, 5, 0)),
    ringRadius: range(rng, 0.26, 0.44, 2),
    energyAuraEdge: true,
    auraIntensity: range(rng, 0.95, 1.38, 2),
    bladeBandages: rng() > 0.65,
    chainAttachments: rng() > 0.35,
    chainLength: range(rng, 0.52, 0.92, 2),
    scaleMultiplier: range(rng, 1.16, 1.38, 2),
  };

  return cfg;
}
