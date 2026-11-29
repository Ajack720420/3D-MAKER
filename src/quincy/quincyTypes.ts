export type WeaponFaction = 'shinigami' | 'quincy';

export type QuincyFormState = 'base' | 'vollstandig';

export type QuincyMaterialMode = 'pure_reishi' | 'hybrid' | 'physical';

export type QuincyBowArchetype =
  | 'kojaku'
  | 'ginrei'
  | 'letzt_stil'
  | 'sternritter_recurve'
  | 'crossbow'
  | 'seraph_longbow'
  | 'twin_crescent'
  | 'cannon_bow';

export type QuincyCrossStyle =
  | 'none'
  | 'classic_cross'
  | 'pentacle'
  | 'sternritter_hex'
  | 'maltese'
  | 'sunburst';

export type QuincyArrowStyle =
  | 'none'
  | 'heilig_pfeil'
  | 'broadhead'
  | 'licht_regen'
  | 'seele_schneider'
  | 'lance';

export type QuincyGripStyle = 'wrapped' | 'gauntlet' | 'crystal_core' | 'armored_riser';

export type QuincyWingStyle =
  | 'none'
  | 'reishi_feathers'
  | 'energy_blades'
  | 'seraph_ribs'
  | 'star_web';

export type QuincySurfacePattern =
  | 'smooth'
  | 'filigree'
  | 'runic_seal'
  | 'cracked_reishi'
  | 'fluted_steel';

export type QuincyLimbStyle = 'sleek' | 'winged' | 'gothic' | 'lattice';

export type QuincyTipFinial = 'razor' | 'barbed' | 'forked' | 'star_crest';

export interface QuincyBowGeometryParams {
  height: number; // meters, 0.9 - 2.25 (full vertical span or horizontal width for crossbow)
  limbWidth: number; // meters, 0.04 - 0.19
  limbThickness: number; // meters, 0.014 - 0.048
  arcDepth: number; // meters, 0.24 - 0.68 (sweep from riser back toward tips)
  recurveTip: number; // -0.22 - 0.50 (tip reflex flare)
  drawPull: number; // meters, 0.0 - 0.54 (bowstring draw pull along -Z)
  asymmetry: number; // -0.25 - 0.35 (upper vs lower limb balance)
  limbSplits: 1 | 2 | 3; // parallel/layered limb tiers rooted seamlessly at riser
  riserScale: number; // 0.75 - 1.45
  limbStyle: QuincyLimbStyle;
  tipFinial: QuincyTipFinial;
}

export interface QuincyRiserParams {
  crossStyle: QuincyCrossStyle;
  gripStyle: QuincyGripStyle;
  surfacePattern: QuincySurfacePattern;
  materialMode: QuincyMaterialMode;
}

export interface QuincyColors {
  reishiGlow: string;
  reishiCore: string;
  frameMetal: string;
  accentMetal: string;
  gripWrap: string;
}

export interface QuincyVollstandigModifiers {
  scaleMultiplier: number; // 0.9 - 1.7
  heiligenscheinHalo: boolean;
  haloSize: number; // 0.24 - 0.68
  wingStyle: QuincyWingStyle;
  wingSpan: number; // 0.55 - 1.55
  floatingSigils: number; // 0 - 6
  reishiAura: boolean;
  auraIntensity: number; // 0.3 - 1.6
  dualBowstrings: boolean;
}

export interface QuincyRiserOverride {
  enabled: boolean;
  params: QuincyRiserParams;
}

export interface QuincyColorOverride {
  enabled: boolean;
  colors: QuincyColors;
}

export interface QuincyFormConfig {
  archetype: QuincyBowArchetype;
  bow: QuincyBowGeometryParams;
  arrowStyle: QuincyArrowStyle;
  dualBowstrings: boolean;
  riserOverride: QuincyRiserOverride;
  colorOverride: QuincyColorOverride;
  modifiers: QuincyVollstandigModifiers;
}

export interface QuincyBaseTheme {
  colors: QuincyColors;
  riser: QuincyRiserParams;
}

/**
 * Single serializable JSON source of truth for Unity C# Mesh generation & Three.js rendering.
 * Pivot convention: Bow grip center is strictly at (0, 0, 0), bow aims along +Z, bowstring pulls along -Z.
 */
export interface QuincyConfig {
  schemaVersion: '1.0.0';
  weaponSystem: 'quincy';
  name: string;
  seed: number;
  pivotOrigin: [0, 0, 0];
  activeForm: QuincyFormState;
  baseTheme: QuincyBaseTheme;
  forms: Record<QuincyFormState, QuincyFormConfig>;
}

export interface ResolvedQuincyParams {
  form: QuincyFormState;
  seed: number;
  archetype: QuincyBowArchetype;
  bow: QuincyBowGeometryParams;
  arrowStyle: QuincyArrowStyle;
  dualBowstrings: boolean;
  riser: QuincyRiserParams;
  colors: QuincyColors;
  modifiers: QuincyVollstandigModifiers;
  inheritance: {
    riserInherited: boolean;
    colorsInherited: boolean;
  };
}

export interface QuincyArchetypeMeta {
  id: QuincyBowArchetype;
  label: string;
  shortLabel: string;
  category: 'reishi' | 'sternritter';
  inspiration: string;
  bow: QuincyBowGeometryParams;
  suggestedMaterial: QuincyMaterialMode;
  suggestedArrow: QuincyArrowStyle;
  suggestedCross: QuincyCrossStyle;
}

export const QUINCY_ARCHETYPE_PRESETS: Record<QuincyBowArchetype, QuincyArchetypeMeta> = {
  kojaku: {
    id: 'kojaku',
    label: 'Kojaku Spirit Bow',
    shortLabel: 'Kojaku',
    category: 'reishi',
    inspiration: 'Uryu classic pure-Reishi sweeping recurve bow',
    bow: {
      height: 1.46,
      limbWidth: 0.084,
      limbThickness: 0.022,
      arcDepth: 0.42,
      recurveTip: 0.28,
      drawPull: 0.34,
      asymmetry: 0.04,
      limbSplits: 1,
      riserScale: 1.0,
      limbStyle: 'sleek',
      tipFinial: 'razor',
    },
    suggestedMaterial: 'pure_reishi',
    suggestedArrow: 'heilig_pfeil',
    suggestedCross: 'classic_cross',
  },
  ginrei: {
    id: 'ginrei',
    label: 'Ginrei Kojaku Web',
    shortLabel: 'Ginrei Web',
    category: 'reishi',
    inspiration: '5-point spider-web spirit bow with radiant energy lattice',
    bow: {
      height: 1.42,
      limbWidth: 0.068,
      limbThickness: 0.02,
      arcDepth: 0.38,
      recurveTip: 0.18,
      drawPull: 0.34,
      asymmetry: 0.0,
      limbSplits: 2,
      riserScale: 1.08,
      limbStyle: 'lattice',
      tipFinial: 'star_crest',
    },
    suggestedMaterial: 'pure_reishi',
    suggestedArrow: 'licht_regen',
    suggestedCross: 'pentacle',
  },
  letzt_stil: {
    id: 'letzt_stil',
    label: 'Letzt Stil Wing-Bow',
    shortLabel: 'Letzt Stil',
    category: 'reishi',
    inspiration: 'Sanrei Glove overload giant asymmetric Reishi wing bow',
    bow: {
      height: 1.84,
      limbWidth: 0.135,
      limbThickness: 0.03,
      arcDepth: 0.5,
      recurveTip: 0.36,
      drawPull: 0.42,
      asymmetry: 0.24,
      limbSplits: 2,
      riserScale: 1.16,
      limbStyle: 'winged',
      tipFinial: 'barbed',
    },
    suggestedMaterial: 'pure_reishi',
    suggestedArrow: 'lance',
    suggestedCross: 'classic_cross',
  },
  sternritter_recurve: {
    id: 'sternritter_recurve',
    label: 'Sternritter Warbow',
    shortLabel: 'Warbow',
    category: 'sternritter',
    inspiration: 'Forged Wandenreich silver-steel heavy gothic recurve',
    bow: {
      height: 1.56,
      limbWidth: 0.096,
      limbThickness: 0.026,
      arcDepth: 0.46,
      recurveTip: 0.34,
      drawPull: 0.36,
      asymmetry: 0.0,
      limbSplits: 1,
      riserScale: 1.1,
      limbStyle: 'gothic',
      tipFinial: 'barbed',
    },
    suggestedMaterial: 'physical',
    suggestedArrow: 'broadhead',
    suggestedCross: 'maltese',
  },
  crossbow: {
    id: 'crossbow',
    label: 'Heilig Crossbow',
    shortLabel: 'Crossbow',
    category: 'sternritter',
    inspiration: 'Horizontal twin-limb tactical arbalest repeater',
    bow: {
      height: 1.18,
      limbWidth: 0.076,
      limbThickness: 0.024,
      arcDepth: 0.38,
      recurveTip: 0.22,
      drawPull: 0.34,
      asymmetry: 0.0,
      limbSplits: 2,
      riserScale: 1.0,
      limbStyle: 'gothic',
      tipFinial: 'forked',
    },
    suggestedMaterial: 'hybrid',
    suggestedArrow: 'heilig_pfeil',
    suggestedCross: 'sternritter_hex',
  },
  seraph_longbow: {
    id: 'seraph_longbow',
    label: 'Seraph Greatbow',
    shortLabel: 'Seraph Bow',
    category: 'reishi',
    inspiration: 'Tall cathedral double-wing imperial greatbow',
    bow: {
      height: 1.92,
      limbWidth: 0.106,
      limbThickness: 0.024,
      arcDepth: 0.48,
      recurveTip: 0.42,
      drawPull: 0.42,
      asymmetry: 0.04,
      limbSplits: 3,
      riserScale: 1.14,
      limbStyle: 'winged',
      tipFinial: 'star_crest',
    },
    suggestedMaterial: 'hybrid',
    suggestedArrow: 'lance',
    suggestedCross: 'sunburst',
  },
  twin_crescent: {
    id: 'twin_crescent',
    label: 'Twin-Crescent Bow',
    shortLabel: 'Crescent',
    category: 'reishi',
    inspiration: 'Layered overlapping double-arc Reishi blades',
    bow: {
      height: 1.54,
      limbWidth: 0.088,
      limbThickness: 0.022,
      arcDepth: 0.54,
      recurveTip: -0.1,
      drawPull: 0.36,
      asymmetry: 0.0,
      limbSplits: 2,
      riserScale: 1.04,
      limbStyle: 'lattice',
      tipFinial: 'forked',
    },
    suggestedMaterial: 'hybrid',
    suggestedArrow: 'seele_schneider',
    suggestedCross: 'sternritter_hex',
  },
  cannon_bow: {
    id: 'cannon_bow',
    label: 'Siege Rail-Bow',
    shortLabel: 'Rail-Bow',
    category: 'sternritter',
    inspiration: 'Heavy twin-fork Sternritter accelerator bow',
    bow: {
      height: 1.62,
      limbWidth: 0.118,
      limbThickness: 0.032,
      arcDepth: 0.44,
      recurveTip: 0.16,
      drawPull: 0.4,
      asymmetry: 0.0,
      limbSplits: 2,
      riserScale: 1.16,
      limbStyle: 'gothic',
      tipFinial: 'forked',
    },
    suggestedMaterial: 'physical',
    suggestedArrow: 'lance',
    suggestedCross: 'sternritter_hex',
  },
};

export function createDefaultQuincyConfig(): QuincyConfig {
  const baseColors: QuincyColors = {
    reishiGlow: '#38bdf8',
    reishiCore: '#e0f7ff',
    frameMetal: '#e6ecf5',
    accentMetal: '#cbd5e1',
    gripWrap: '#1e293b',
  };
  const baseRiser: QuincyRiserParams = {
    crossStyle: 'classic_cross',
    gripStyle: 'gauntlet',
    surfacePattern: 'filigree',
    materialMode: 'pure_reishi',
  };

  return {
    schemaVersion: '1.0.0',
    weaponSystem: 'quincy',
    name: 'Kojaku Spirit Bow',
    seed: 2048,
    pivotOrigin: [0, 0, 0],
    activeForm: 'base',
    baseTheme: {
      colors: { ...baseColors },
      riser: { ...baseRiser },
    },
    forms: {
      base: {
        archetype: 'kojaku',
        bow: { ...QUINCY_ARCHETYPE_PRESETS.kojaku.bow },
        arrowStyle: 'heilig_pfeil',
        dualBowstrings: false,
        riserOverride: { enabled: false, params: { ...baseRiser } },
        colorOverride: { enabled: false, colors: { ...baseColors } },
        modifiers: {
          scaleMultiplier: 1.0,
          heiligenscheinHalo: false,
          haloSize: 0.36,
          wingStyle: 'none',
          wingSpan: 0.95,
          floatingSigils: 0,
          reishiAura: false,
          auraIntensity: 0.9,
          dualBowstrings: false,
        },
      },
      vollstandig: {
        archetype: 'letzt_stil',
        bow: { ...QUINCY_ARCHETYPE_PRESETS.letzt_stil.bow },
        arrowStyle: 'lance',
        dualBowstrings: true,
        riserOverride: {
          enabled: false,
          params: { ...baseRiser, gripStyle: 'gauntlet', crossStyle: 'sunburst' },
        },
        colorOverride: {
          enabled: false,
          colors: { ...baseColors },
        },
        modifiers: {
          scaleMultiplier: 1.12,
          heiligenscheinHalo: true,
          haloSize: 0.44,
          wingStyle: 'reishi_feathers',
          wingSpan: 1.15,
          floatingSigils: 3,
          reishiAura: true,
          auraIntensity: 1.2,
          dualBowstrings: true,
        },
      },
    },
  };
}

export const QUINCY_STARTER_TEMPLATES: Record<string, () => QuincyConfig> = {
  uryu_kojaku: createDefaultQuincyConfig,
  ginrei_kojaku: () => {
    const cfg = createDefaultQuincyConfig();
    cfg.name = 'Ginrei Kojaku';
    cfg.baseTheme.colors = {
      reishiGlow: '#0ea5e9',
      reishiCore: '#f0f9ff',
      frameMetal: '#e2e8f0',
      accentMetal: '#93c5fd',
      gripWrap: '#0f172a',
    };
    cfg.baseTheme.riser = {
      crossStyle: 'pentacle',
      gripStyle: 'crystal_core',
      surfacePattern: 'runic_seal',
      materialMode: 'pure_reishi',
    };
    cfg.forms.base.archetype = 'ginrei';
    cfg.forms.base.bow = { ...QUINCY_ARCHETYPE_PRESETS.ginrei.bow };
    cfg.forms.base.arrowStyle = 'licht_regen';
    cfg.forms.vollstandig.archetype = 'ginrei';
    cfg.forms.vollstandig.bow = {
      ...QUINCY_ARCHETYPE_PRESETS.ginrei.bow,
      height: 1.72,
      limbWidth: 0.095,
      limbSplits: 3,
      drawPull: 0.44,
    };
    cfg.forms.vollstandig.arrowStyle = 'licht_regen';
    cfg.forms.vollstandig.modifiers = {
      scaleMultiplier: 1.12,
      heiligenscheinHalo: true,
      haloSize: 0.48,
      wingStyle: 'star_web',
      wingSpan: 1.24,
      floatingSigils: 5,
      reishiAura: true,
      auraIntensity: 1.25,
      dualBowstrings: true,
    };
    return cfg;
  },
  sternritter_imperial: () => {
    const cfg = createDefaultQuincyConfig();
    cfg.name = 'Wandenreich Warbow';
    cfg.baseTheme.colors = {
      reishiGlow: '#60a5fa',
      reishiCore: '#ffffff',
      frameMetal: '#f1f5f9',
      accentMetal: '#d4af37',
      gripWrap: '#1e2433',
    };
    cfg.baseTheme.riser = {
      crossStyle: 'maltese',
      gripStyle: 'armored_riser',
      surfacePattern: 'filigree',
      materialMode: 'physical',
    };
    cfg.forms.base.archetype = 'sternritter_recurve';
    cfg.forms.base.bow = { ...QUINCY_ARCHETYPE_PRESETS.sternritter_recurve.bow };
    cfg.forms.base.arrowStyle = 'broadhead';
    cfg.forms.vollstandig.archetype = 'seraph_longbow';
    cfg.forms.vollstandig.bow = { ...QUINCY_ARCHETYPE_PRESETS.seraph_longbow.bow };
    cfg.forms.vollstandig.arrowStyle = 'lance';
    cfg.forms.vollstandig.riserOverride = {
      enabled: true,
      params: {
        crossStyle: 'sunburst',
        gripStyle: 'armored_riser',
        surfacePattern: 'filigree',
        materialMode: 'hybrid',
      },
    };
    cfg.forms.vollstandig.modifiers = {
      scaleMultiplier: 1.1,
      heiligenscheinHalo: true,
      haloSize: 0.46,
      wingStyle: 'seraph_ribs',
      wingSpan: 1.28,
      floatingSigils: 4,
      reishiAura: true,
      auraIntensity: 1.15,
      dualBowstrings: true,
    };
    return cfg;
  },
  sternritter_crossbow: () => {
    const cfg = createDefaultQuincyConfig();
    cfg.name = 'Heilig Arbalest';
    cfg.baseTheme.colors = {
      reishiGlow: '#f43f5e',
      reishiCore: '#ffe4e6',
      frameMetal: '#262b38',
      accentMetal: '#cbd5e1',
      gripWrap: '#14171f',
    };
    cfg.baseTheme.riser = {
      crossStyle: 'sternritter_hex',
      gripStyle: 'armored_riser',
      surfacePattern: 'fluted_steel',
      materialMode: 'hybrid',
    };
    cfg.forms.base.archetype = 'crossbow';
    cfg.forms.base.bow = { ...QUINCY_ARCHETYPE_PRESETS.crossbow.bow };
    cfg.forms.base.arrowStyle = 'heilig_pfeil';
    cfg.forms.base.dualBowstrings = true;
    cfg.forms.vollstandig.archetype = 'cannon_bow';
    cfg.forms.vollstandig.bow = { ...QUINCY_ARCHETYPE_PRESETS.cannon_bow.bow };
    cfg.forms.vollstandig.arrowStyle = 'lance';
    cfg.forms.vollstandig.modifiers = {
      scaleMultiplier: 1.14,
      heiligenscheinHalo: true,
      haloSize: 0.44,
      wingStyle: 'energy_blades',
      wingSpan: 1.22,
      floatingSigils: 4,
      reishiAura: true,
      auraIntensity: 1.35,
      dualBowstrings: true,
    };
    return cfg;
  },
  seele_hunter: () => {
    const cfg = createDefaultQuincyConfig();
    cfg.name = 'Seele Crescent';
    cfg.baseTheme.colors = {
      reishiGlow: '#22d3ee',
      reishiCore: '#ecfeff',
      frameMetal: '#dbe4f0',
      accentMetal: '#3b82f6',
      gripWrap: '#111827',
    };
    cfg.baseTheme.riser = {
      crossStyle: 'sternritter_hex',
      gripStyle: 'wrapped',
      surfacePattern: 'cracked_reishi',
      materialMode: 'hybrid',
    };
    cfg.forms.base.archetype = 'twin_crescent';
    cfg.forms.base.bow = { ...QUINCY_ARCHETYPE_PRESETS.twin_crescent.bow };
    cfg.forms.base.arrowStyle = 'seele_schneider';
    cfg.forms.vollstandig.archetype = 'twin_crescent';
    cfg.forms.vollstandig.bow = {
      ...QUINCY_ARCHETYPE_PRESETS.twin_crescent.bow,
      height: 1.78,
      limbWidth: 0.125,
      limbSplits: 3,
      drawPull: 0.42,
    };
    cfg.forms.vollstandig.arrowStyle = 'seele_schneider';
    cfg.forms.vollstandig.modifiers = {
      scaleMultiplier: 1.12,
      heiligenscheinHalo: true,
      haloSize: 0.42,
      wingStyle: 'energy_blades',
      wingSpan: 1.18,
      floatingSigils: 4,
      reishiAura: true,
      auraIntensity: 1.2,
      dualBowstrings: true,
    };
    return cfg;
  },
  seraph_greatbow: () => {
    const cfg = createDefaultQuincyConfig();
    cfg.name = 'Seraphim Himmelsbogen';
    cfg.baseTheme.colors = {
      reishiGlow: '#facc15',
      reishiCore: '#fefce8',
      frameMetal: '#f8fafc',
      accentMetal: '#eab308',
      gripWrap: '#1e2433',
    };
    cfg.baseTheme.riser = {
      crossStyle: 'sunburst',
      gripStyle: 'armored_riser',
      surfacePattern: 'filigree',
      materialMode: 'hybrid',
    };
    cfg.forms.base.archetype = 'seraph_longbow';
    cfg.forms.base.bow = { ...QUINCY_ARCHETYPE_PRESETS.seraph_longbow.bow, limbSplits: 2 };
    cfg.forms.base.arrowStyle = 'broadhead';
    cfg.forms.vollstandig.archetype = 'seraph_longbow';
    cfg.forms.vollstandig.bow = {
      ...QUINCY_ARCHETYPE_PRESETS.seraph_longbow.bow,
      height: 2.08,
      limbSplits: 3,
      limbStyle: 'winged',
      tipFinial: 'star_crest',
    };
    cfg.forms.vollstandig.arrowStyle = 'lance';
    cfg.forms.vollstandig.modifiers = {
      scaleMultiplier: 1.1,
      heiligenscheinHalo: true,
      haloSize: 0.5,
      wingStyle: 'reishi_feathers',
      wingSpan: 1.32,
      floatingSigils: 4,
      reishiAura: true,
      auraIntensity: 1.25,
      dualBowstrings: true,
    };
    return cfg;
  },
};

/**
 * Enforces the Base Spirit Bow -> Vollständig Design Inheritance Rule.
 */
export function resolveQuincyParams(
  config: QuincyConfig,
  formOverride?: QuincyFormState,
): ResolvedQuincyParams {
  const form = formOverride ?? config.activeForm;
  const f = config.forms[form];
  const isBase = form === 'base';

  const riserInherited = isBase || !f.riserOverride.enabled;
  const colorsInherited = isBase || !f.colorOverride.enabled;
  const scale = isBase ? 1.0 : f.modifiers.scaleMultiplier;

  return {
    form,
    seed: config.seed,
    archetype: f.archetype,
    bow: {
      height: f.bow.height * scale,
      limbWidth: f.bow.limbWidth * Math.pow(scale, 0.72),
      limbThickness: f.bow.limbThickness * Math.pow(scale, 0.58),
      arcDepth: f.bow.arcDepth * scale,
      recurveTip: f.bow.recurveTip,
      drawPull: f.bow.drawPull * Math.pow(scale, 0.85),
      asymmetry: f.bow.asymmetry,
      limbSplits: f.bow.limbSplits,
      riserScale: f.bow.riserScale * Math.pow(scale, 0.45),
      limbStyle: f.bow.limbStyle ?? 'sleek',
      tipFinial: f.bow.tipFinial ?? 'razor',
    },
    arrowStyle: f.arrowStyle,
    dualBowstrings: isBase ? f.dualBowstrings : f.dualBowstrings || f.modifiers.dualBowstrings,
    riser: riserInherited ? { ...config.baseTheme.riser } : { ...f.riserOverride.params },
    colors: colorsInherited ? { ...config.baseTheme.colors } : { ...f.colorOverride.colors },
    modifiers: isBase
      ? {
          scaleMultiplier: 1.0,
          heiligenscheinHalo: false,
          haloSize: 0.36,
          wingStyle: 'none',
          wingSpan: 0.9,
          floatingSigils: 0,
          reishiAura: false,
          auraIntensity: 0,
          dualBowstrings: false,
        }
      : { ...f.modifiers },
    inheritance: {
      riserInherited,
      colorsInherited,
    },
  };
}

export function parseQuincyConfigJson(raw: string): QuincyConfig {
  const parsed = JSON.parse(raw) as Partial<QuincyConfig>;
  if (!parsed || typeof parsed !== 'object' || parsed.weaponSystem !== 'quincy') {
    throw new Error('Not a Quincy configuration object.');
  }
  if (!parsed.baseTheme || !parsed.forms || !parsed.forms.base || !parsed.forms.vollstandig) {
    throw new Error('Missing required Quincy bow fields (baseTheme or forms).');
  }
  const fallback = createDefaultQuincyConfig();
  return {
    ...fallback,
    ...parsed,
    schemaVersion: '1.0.0',
    weaponSystem: 'quincy',
    pivotOrigin: [0, 0, 0],
    baseTheme: {
      colors: { ...fallback.baseTheme.colors, ...parsed.baseTheme.colors },
      riser: { ...fallback.baseTheme.riser, ...parsed.baseTheme.riser },
    },
    forms: {
      base: {
        ...fallback.forms.base,
        ...parsed.forms.base,
        bow: { ...fallback.forms.base.bow, ...parsed.forms.base.bow },
        modifiers: { ...fallback.forms.base.modifiers, ...parsed.forms.base.modifiers },
      },
      vollstandig: {
        ...fallback.forms.vollstandig,
        ...parsed.forms.vollstandig,
        bow: { ...fallback.forms.vollstandig.bow, ...parsed.forms.vollstandig.bow },
        modifiers: { ...fallback.forms.vollstandig.modifiers, ...parsed.forms.vollstandig.modifiers },
      },
    },
  };
}
