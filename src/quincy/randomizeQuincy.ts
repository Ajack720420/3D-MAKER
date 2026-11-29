import {
  createDefaultQuincyConfig,
  QUINCY_ARCHETYPE_PRESETS,
  QuincyArrowStyle,
  QuincyBowArchetype,
  QuincyColors,
  QuincyConfig,
  QuincyCrossStyle,
  QuincyGripStyle,
  QuincyLimbStyle,
  QuincyMaterialMode,
  QuincySurfacePattern,
  QuincyTipFinial,
  QuincyWingStyle,
} from './quincyTypes';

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

export interface QuincyOrderTheme {
  label: string;
  colors: QuincyColors;
  preferredMaterials: QuincyMaterialMode[];
  crosses: QuincyCrossStyle[];
  patterns: QuincySurfacePattern[];
  wings: QuincyWingStyle[];
  prefixes: string[];
}

export const QUINCY_ORDER_THEMES: QuincyOrderTheme[] = [
  {
    label: 'Quincy Azure',
    colors: {
      reishiGlow: '#38bdf8',
      reishiCore: '#e0f7ff',
      frameMetal: '#e6ecf5',
      accentMetal: '#cbd5e1',
      gripWrap: '#1e293b',
    },
    preferredMaterials: ['pure_reishi', 'hybrid'],
    crosses: ['classic_cross', 'pentacle', 'sternritter_hex'],
    patterns: ['filigree', 'runic_seal'],
    wings: ['reishi_feathers', 'star_web', 'energy_blades'],
    prefixes: ['Himmel', 'Silber', 'Stern', 'Licht'],
  },
  {
    label: 'Imperial Wandenreich',
    colors: {
      reishiGlow: '#facc15',
      reishiCore: '#fefce8',
      frameMetal: '#f8fafc',
      accentMetal: '#d4af37',
      gripWrap: '#1e2433',
    },
    preferredMaterials: ['physical', 'hybrid'],
    crosses: ['sunburst', 'maltese', 'sternritter_hex'],
    patterns: ['filigree', 'fluted_steel'],
    wings: ['seraph_ribs', 'reishi_feathers'],
    prefixes: ['König', 'Heilig', 'Kaiser', 'Sonnen'],
  },
  {
    label: 'Sternritter Crimson',
    colors: {
      reishiGlow: '#f43f5e',
      reishiCore: '#ffe4e6',
      frameMetal: '#262b38',
      accentMetal: '#e2e8f0',
      gripWrap: '#111318',
    },
    preferredMaterials: ['hybrid', 'physical'],
    crosses: ['maltese', 'sternritter_hex', 'classic_cross'],
    patterns: ['cracked_reishi', 'fluted_steel'],
    wings: ['energy_blades', 'seraph_ribs'],
    prefixes: ['Blut', 'Scharlach', 'Eisen', 'Krieg'],
  },
  {
    label: 'Letzt Stil Cyan',
    colors: {
      reishiGlow: '#22d3ee',
      reishiCore: '#ecfeff',
      frameMetal: '#dbe4f0',
      accentMetal: '#38bdf8',
      gripWrap: '#0f172a',
    },
    preferredMaterials: ['pure_reishi', 'hybrid'],
    crosses: ['classic_cross', 'pentacle', 'sunburst'],
    patterns: ['runic_seal', 'cracked_reishi'],
    wings: ['reishi_feathers', 'energy_blades'],
    prefixes: ['Aether', 'Blitz', 'Kojaku', 'Glanz'],
  },
  {
    label: 'Emerald Hunter',
    colors: {
      reishiGlow: '#10b981',
      reishiCore: '#d1fae5',
      frameMetal: '#e2e8f0',
      accentMetal: '#94a3b8',
      gripWrap: '#0f172a',
    },
    preferredMaterials: ['pure_reishi', 'hybrid', 'physical'],
    crosses: ['pentacle', 'classic_cross', 'sternritter_hex'],
    patterns: ['filigree', 'runic_seal'],
    wings: ['star_web', 'reishi_feathers'],
    prefixes: ['Jäger', 'Smaragd', 'Wind', 'Falken'],
  },
  {
    label: 'Vollständig Violet',
    colors: {
      reishiGlow: '#a855f7',
      reishiCore: '#f3e8ff',
      frameMetal: '#1e2230',
      accentMetal: '#e5e7eb',
      gripWrap: '#18181b',
    },
    preferredMaterials: ['hybrid', 'pure_reishi'],
    crosses: ['sternritter_hex', 'sunburst', 'maltese'],
    patterns: ['cracked_reishi', 'runic_seal'],
    wings: ['energy_blades', 'star_web'],
    prefixes: ['Nacht', 'Schatten', 'Mond', 'Geist'],
  },
  {
    label: 'Rose Seraph',
    colors: {
      reishiGlow: '#ec4899',
      reishiCore: '#fdf2f8',
      frameMetal: '#f8fafc',
      accentMetal: '#e2e8f0',
      gripWrap: '#3b0764',
    },
    preferredMaterials: ['pure_reishi', 'hybrid'],
    crosses: ['sunburst', 'pentacle', 'classic_cross'],
    patterns: ['filigree', 'runic_seal'],
    wings: ['reishi_feathers', 'seraph_ribs'],
    prefixes: ['Seraph', 'Engel', 'Rosen', 'Strahl'],
  },
  {
    label: 'Obsidian Silver',
    colors: {
      reishiGlow: '#60a5fa',
      reishiCore: '#f0f9ff',
      frameMetal: '#1f2430',
      accentMetal: '#cbd5e1',
      gripWrap: '#090b10',
    },
    preferredMaterials: ['physical', 'hybrid'],
    crosses: ['maltese', 'sternritter_hex'],
    patterns: ['fluted_steel', 'filigree'],
    wings: ['seraph_ribs', 'energy_blades'],
    prefixes: ['Stahl', 'Dunkel', 'Ritter', 'Kreuz'],
  },
];

const QUINCY_SUFFIXES = [
  'bogen',
  'pfeil',
  'licht',
  'krone',
  'kreuz',
  'flügel',
  'strahl',
  'schuss',
];

const BOW_EVOLUTIONS: Array<{
  base: QuincyBowArchetype;
  vollstandig: QuincyBowArchetype;
  baseLimbStyles: QuincyLimbStyle[];
  vollLimbStyles: QuincyLimbStyle[];
  baseFinials: QuincyTipFinial[];
  vollFinials: QuincyTipFinial[];
  baseArrows: QuincyArrowStyle[];
  vollArrows: QuincyArrowStyle[];
}> = [
  {
    base: 'kojaku',
    vollstandig: 'letzt_stil',
    baseLimbStyles: ['sleek', 'winged'],
    vollLimbStyles: ['winged', 'lattice'],
    baseFinials: ['razor', 'barbed', 'star_crest'],
    vollFinials: ['barbed', 'star_crest', 'forked'],
    baseArrows: ['heilig_pfeil', 'broadhead'],
    vollArrows: ['lance', 'licht_regen'],
  },
  {
    base: 'ginrei',
    vollstandig: 'ginrei',
    baseLimbStyles: ['lattice', 'sleek'],
    vollLimbStyles: ['lattice', 'winged'],
    baseFinials: ['star_crest', 'forked'],
    vollFinials: ['star_crest', 'forked'],
    baseArrows: ['licht_regen', 'heilig_pfeil'],
    vollArrows: ['licht_regen', 'lance'],
  },
  {
    base: 'sternritter_recurve',
    vollstandig: 'seraph_longbow',
    baseLimbStyles: ['gothic', 'sleek'],
    vollLimbStyles: ['winged', 'gothic'],
    baseFinials: ['barbed', 'forked'],
    vollFinials: ['star_crest', 'barbed'],
    baseArrows: ['broadhead', 'heilig_pfeil'],
    vollArrows: ['lance', 'broadhead'],
  },
  {
    base: 'crossbow',
    vollstandig: 'cannon_bow',
    baseLimbStyles: ['gothic', 'lattice'],
    vollLimbStyles: ['gothic', 'lattice'],
    baseFinials: ['forked', 'barbed'],
    vollFinials: ['forked', 'star_crest'],
    baseArrows: ['heilig_pfeil', 'broadhead'],
    vollArrows: ['lance', 'licht_regen'],
  },
  {
    base: 'twin_crescent',
    vollstandig: 'seraph_longbow',
    baseLimbStyles: ['lattice', 'winged'],
    vollLimbStyles: ['winged', 'lattice'],
    baseFinials: ['forked', 'barbed'],
    vollFinials: ['star_crest', 'forked'],
    baseArrows: ['seele_schneider', 'heilig_pfeil'],
    vollArrows: ['seele_schneider', 'lance'],
  },
  {
    base: 'seraph_longbow',
    vollstandig: 'letzt_stil',
    baseLimbStyles: ['winged', 'gothic'],
    vollLimbStyles: ['winged'],
    baseFinials: ['star_crest', 'razor'],
    vollFinials: ['star_crest', 'barbed'],
    baseArrows: ['broadhead', 'heilig_pfeil'],
    vollArrows: ['lance', 'licht_regen'],
  },
];

/**
 * Generates a cohesive, instantly badass Quincy Spirit Bow + matching Vollständig evolution.
 */
export function generateRandomQuincyBow(seedInput?: number): QuincyConfig {
  const seed = seedInput ?? Math.floor(Math.random() * 899999 + 100000);
  const rng = mulberry32(seed);

  const theme = pick(rng, QUINCY_ORDER_THEMES);
  const evo = pick(rng, BOW_EVOLUTIONS);
  const materialMode = pick(rng, theme.preferredMaterials);

  const cfg = createDefaultQuincyConfig();
  cfg.seed = seed;
  cfg.name = `${pick(rng, theme.prefixes)}${pick(rng, QUINCY_SUFFIXES)}`;

  const gripStyle: QuincyGripStyle =
    materialMode === 'pure_reishi'
      ? pick(rng, ['gauntlet', 'crystal_core'])
      : materialMode === 'physical'
        ? pick(rng, ['armored_riser', 'wrapped'])
        : pick(rng, ['armored_riser', 'gauntlet', 'wrapped']);

  cfg.baseTheme = {
    colors: { ...theme.colors },
    riser: {
      crossStyle: pick(rng, theme.crosses),
      gripStyle,
      surfacePattern: pick(rng, theme.patterns),
      materialMode,
    },
  };

  // Base Spirit Bow — well-proportioned within clean aesthetic bounds
  const basePreset = QUINCY_ARCHETYPE_PRESETS[evo.base].bow;
  cfg.forms.base.archetype = evo.base;
  cfg.forms.base.bow = {
    ...basePreset,
    height: Number((basePreset.height * range(rng, 0.94, 1.08, 3)).toFixed(2)),
    limbWidth: Number((basePreset.limbWidth * range(rng, 0.9, 1.12, 3)).toFixed(3)),
    arcDepth: Number((basePreset.arcDepth * range(rng, 0.92, 1.1, 3)).toFixed(2)),
    recurveTip: Number((basePreset.recurveTip + range(rng, -0.06, 0.08, 2)).toFixed(2)),
    drawPull: range(rng, 0.28, 0.42, 2),
    limbSplits: rng() > 0.45 ? 2 : 1,
    limbStyle: pick(rng, evo.baseLimbStyles),
    tipFinial: pick(rng, evo.baseFinials),
  };
  cfg.forms.base.arrowStyle = pick(rng, evo.baseArrows);
  cfg.forms.base.dualBowstrings = evo.base === 'crossbow' ? true : rng() > 0.72;

  // Vollständig evolution — inherits base theme cleanly while scaling into angelic overdrive!
  const vollPreset = QUINCY_ARCHETYPE_PRESETS[evo.vollstandig].bow;
  cfg.forms.vollstandig.archetype = evo.vollstandig;
  cfg.forms.vollstandig.bow = {
    ...vollPreset,
    height: Number((vollPreset.height * range(rng, 0.96, 1.08, 3)).toFixed(2)),
    limbWidth: Number((vollPreset.limbWidth * range(rng, 0.92, 1.12, 3)).toFixed(3)),
    arcDepth: Number((vollPreset.arcDepth * range(rng, 0.95, 1.1, 3)).toFixed(2)),
    drawPull: range(rng, 0.36, 0.48, 2),
    limbSplits: rng() > 0.42 ? 3 : 2,
    limbStyle: pick(rng, evo.vollLimbStyles),
    tipFinial: pick(rng, evo.vollFinials),
  };
  cfg.forms.vollstandig.arrowStyle = pick(rng, evo.vollArrows);
  cfg.forms.vollstandig.dualBowstrings = true;
  cfg.forms.vollstandig.riserOverride = { enabled: false, params: { ...cfg.baseTheme.riser } };
  cfg.forms.vollstandig.colorOverride = { enabled: false, colors: { ...cfg.baseTheme.colors } };
  cfg.forms.vollstandig.modifiers = {
    scaleMultiplier: range(rng, 1.08, 1.18, 2),
    heiligenscheinHalo: true,
    haloSize: range(rng, 0.4, 0.52, 2),
    wingStyle: pick(rng, theme.wings),
    wingSpan: range(rng, 1.1, 1.34, 2),
    floatingSigils: Math.floor(range(rng, 3, 5, 0)),
    reishiAura: true,
    auraIntensity: range(rng, 1.1, 1.35, 2),
    dualBowstrings: true,
  };

  return cfg;
}

/**
 * Evolves a coherent Vollständig upgrade directly from the user's current Base Spirit Bow,
 * keeping their base colors, cross emblem, and material locked while escalating the silhouette,
 * limb tiers, halo crown, wings, and projectile.
 */
export function evolveVollstandigFromBase(config: QuincyConfig, seedInput?: number): QuincyConfig {
  const seed = seedInput ?? (config.seed + 7919) % 999999;
  const rng = mulberry32(seed);
  const base = config.forms.base;

  const evolutionMap: Record<QuincyBowArchetype, QuincyBowArchetype> = {
    kojaku: 'letzt_stil',
    ginrei: 'ginrei',
    letzt_stil: 'letzt_stil',
    sternritter_recurve: 'seraph_longbow',
    crossbow: 'cannon_bow',
    seraph_longbow: 'seraph_longbow',
    twin_crescent: 'twin_crescent',
    cannon_bow: 'cannon_bow',
  };

  const nextArch = evolutionMap[base.archetype];
  const preset = QUINCY_ARCHETYPE_PRESETS[nextArch].bow;

  const nextWings: QuincyWingStyle =
    base.archetype === 'ginrei'
      ? 'star_web'
      : base.archetype === 'crossbow' || base.archetype === 'cannon_bow'
        ? 'energy_blades'
        : base.archetype === 'sternritter_recurve'
          ? 'seraph_ribs'
          : 'reishi_feathers';

  return {
    ...config,
    forms: {
      ...config.forms,
      vollstandig: {
        ...config.forms.vollstandig,
        archetype: nextArch,
        bow: {
          ...preset,
          height: Number(Math.min(2.15, Math.max(preset.height, base.bow.height * 1.14)).toFixed(2)),
          limbWidth: Number(Math.min(0.16, Math.max(preset.limbWidth, base.bow.limbWidth * 1.18)).toFixed(3)),
          limbSplits: base.bow.limbSplits === 1 ? 2 : 3,
          limbStyle: base.bow.limbStyle === 'sleek' ? 'winged' : base.bow.limbStyle,
          tipFinial: base.bow.tipFinial === 'razor' ? 'star_crest' : base.bow.tipFinial,
        },
        arrowStyle:
          base.arrowStyle === 'licht_regen' || base.arrowStyle === 'seele_schneider'
            ? base.arrowStyle
            : 'lance',
        dualBowstrings: true,
        riserOverride: { enabled: false, params: { ...config.baseTheme.riser } },
        colorOverride: { enabled: false, colors: { ...config.baseTheme.colors } },
        modifiers: {
          scaleMultiplier: range(rng, 1.08, 1.16, 2),
          heiligenscheinHalo: true,
          haloSize: range(rng, 0.42, 0.52, 2),
          wingStyle: nextWings,
          wingSpan: range(rng, 1.14, 1.32, 2),
          floatingSigils: Math.floor(range(rng, 3, 5, 0)),
          reishiAura: true,
          auraIntensity: 1.22,
          dualBowstrings: true,
        },
      },
    },
  };
}
