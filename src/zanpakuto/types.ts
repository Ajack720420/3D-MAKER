export type TransformationState = 'sealed' | 'shikai' | 'bankai';

export type BladeArchetype =
  | 'katana'
  | 'cleaver'
  | 'hooked'
  | 'jagged'
  | 'twin_prong'
  | 'nodachi'
  | 'scythe'
  | 'twin_scythe'
  | 'scimitar'
  | 'branched'
  | 'naginata'
  | 'double_blade';

export type BladePattern =
  | 'clean'
  | 'two_tone'
  | 'damascus'
  | 'segmented'
  | 'runes'
  | 'cracked'
  | 'striped';

export type HamonPattern = 'straight' | 'wavy' | 'flame' | 'sawtooth' | 'none';

export type GuardShape =
  | 'none'
  | 'round'
  | 'octagonal'
  | 'cross'
  | 'spiked'
  | 'crescent'
  | 'diamond'
  | 'petal'
  | 'winged'
  | 'swirl';

export type WrapPattern =
  | 'diamond'
  | 'leather'
  | 'bandages'
  | 'spiral_rib'
  | 'hex_scales'
  | 'cord_rings'
  | 'chain_wrap';

export type PommelAttachment =
  | 'none'
  | 'ring'
  | 'chain'
  | 'tassel'
  | 'ofuda_chain'
  | 'double_tassel'
  | 'pommel_spike'
  | 'crescent_tail'
  | 'weighted_orb';

export type SecondaryBladeShape = 'straight' | 'curved' | 'hooked' | 'barbed';

export type HiltStyle = 'auto' | 'katana_tsuka' | 'polearm_staff' | 'combat_rod' | 'twin_staff';

export interface BladeGeometryParams {
  length: number; // meters, 0.45 - 2.6
  width: number; // meters, 0.025 - 0.34
  thickness: number; // meters, 0.005 - 0.045
  curvature: number; // sori/arc curve offset in meters, -0.15 - 0.35
  tipTaper: number; // 0.05 - 0.55
  asymmetry: number; // 0 (symmetrical double-edge) to 1 (single-edge/cleaver offset)
  /** Secondary feature controls (Branch / Hook / Twin-Prong / Scythe & Naginata head) */
  secondaryPosition: number; // 0.15 - 0.88: vertical placement fraction along primary blade/shaft
  secondaryLength: number; // 0.18 - 0.90: relative length/reach of secondary blade or prongs
  secondaryAngle: number; // -55 to 65 degrees: branch angle, prong spread, hook sweep, or scythe drop
  secondaryWidth: number; // 0.35 - 1.65: relative width multiplier of secondary blade
  secondaryShape: SecondaryBladeShape; // silhouette style of secondary blade/hook/prongs
}

export interface SurfaceDetailParams {
  chipDensity: number; // 0 - 1
  chipDepth: number; // 0 - 1
  battleScratches: number; // 0 - 1
  hamonPattern: HamonPattern;
  bladePattern: BladePattern;
}

export interface GuardParams {
  shape: GuardShape;
  scale: number; // 0.5 - 2.2
  thickness: number; // 0.004 - 0.03
}

export interface HiltParams {
  length: number; // meters, 0.18 - 1.35 (supports polearm shafts too)
  curve: number; // meters, -0.05 - 0.08
  wrapPattern: WrapPattern;
  pommelAttachment: PommelAttachment;
  hiltStyle: HiltStyle;
}

export interface WeaponColors {
  bladeSteel: string;
  edgeGlow: string;
  guardMetal: string;
  hiltWrap: string;
  samegawa: string;
}

export interface StateModifiers {
  dualWield: boolean;
  floatingRings: number; // 0 - 6
  ringRadius: number; // 0.12 - 0.55
  energyAuraEdge: boolean;
  auraIntensity: number; // 0.2 - 1.5
  bladeBandages: boolean;
  chainAttachments: boolean;
  chainLength: number; // 0.2 - 1.2
  scaleMultiplier: number; // 0.75 - 2.0
}

export interface GuardOverride {
  enabled: boolean;
  params: GuardParams;
}

export interface HiltOverride {
  enabled: boolean;
  params: HiltParams;
}

export interface ColorOverride {
  enabled: boolean;
  colors: WeaponColors;
}

export interface SurfaceOverride {
  enabled: boolean;
  params: SurfaceDetailParams;
}

export interface TransformationStateConfig {
  archetype: BladeArchetype;
  blade: BladeGeometryParams;
  guardOverride: GuardOverride;
  hiltOverride: HiltOverride;
  colorOverride: ColorOverride;
  surfaceOverride: SurfaceOverride;
  modifiers: StateModifiers;
}

export interface BaseThemeConfig {
  colors: WeaponColors;
  hilt: HiltParams;
  guard: GuardParams;
  surface: SurfaceDetailParams;
}

/**
 * Single serializable JSON source of truth for Unity C# Mesh generation & Three.js rendering.
 * Pivot convention: Hilt grip center is strictly at (0, 0, 0), blade extends along +Y, cutting edge along +Z.
 */
export interface WeaponConfig {
  schemaVersion: '1.0.0';
  name: string;
  seed: number;
  pivotOrigin: [0, 0, 0];
  activeState: TransformationState;
  baseTheme: BaseThemeConfig;
  states: Record<TransformationState, TransformationStateConfig>;
}

/**
 * Fully resolved procedural parameters for a specific transformation state
 * after applying the Sealed -> Shikai/Bankai Design Inheritance Rule.
 */
export interface ResolvedWeaponParams {
  state: TransformationState;
  seed: number;
  archetype: BladeArchetype;
  blade: BladeGeometryParams;
  surface: SurfaceDetailParams;
  guard: GuardParams;
  hilt: HiltParams;
  colors: WeaponColors;
  modifiers: StateModifiers;
  inheritance: {
    guardInherited: boolean;
    hiltInherited: boolean;
    colorsInherited: boolean;
    surfaceInherited: boolean;
  };
}

export interface ArchetypePresetMeta {
  id: BladeArchetype;
  label: string;
  shortLabel: string;
  category: 'sword' | 'exotic' | 'polearm';
  inspiration: string;
  blade: BladeGeometryParams;
  suggestedGuard?: GuardShape;
  suggestedChipDensity?: number;
  suggestedChipDepth?: number;
}

export const BLADE_ARCHETYPE_PRESETS: Record<BladeArchetype, ArchetypePresetMeta> = {
  katana: {
    id: 'katana',
    label: 'Classic Katana',
    shortLabel: 'Katana',
    category: 'sword',
    inspiration: 'Standard Shinigami uchigatana',
    blade: {
      length: 0.92,
      width: 0.044,
      thickness: 0.011,
      curvature: 0.055,
      tipTaper: 0.16,
      asymmetry: 0.82,
      secondaryPosition: 0.5,
      secondaryLength: 0.45,
      secondaryAngle: 25,
      secondaryWidth: 1.0,
      secondaryShape: 'straight',
    },
    suggestedGuard: 'round',
    suggestedChipDensity: 0.05,
    suggestedChipDepth: 0.1,
  },
  nodachi: {
    id: 'nodachi',
    label: 'Nodachi',
    shortLabel: 'Nodachi',
    category: 'sword',
    inspiration: 'Sweeping great odachi',
    blade: {
      length: 1.62,
      width: 0.052,
      thickness: 0.013,
      curvature: 0.135,
      tipTaper: 0.18,
      asymmetry: 0.85,
      secondaryPosition: 0.5,
      secondaryLength: 0.45,
      secondaryAngle: 25,
      secondaryWidth: 1.0,
      secondaryShape: 'straight',
    },
    suggestedGuard: 'round',
    suggestedChipDensity: 0.06,
    suggestedChipDepth: 0.1,
  },
  cleaver: {
    id: 'cleaver',
    label: 'Oversized Cleaver',
    shortLabel: 'Cleaver',
    category: 'sword',
    inspiration: 'Zangetsu-style executioner blade',
    blade: {
      length: 1.48,
      width: 0.24,
      thickness: 0.024,
      curvature: 0.025,
      tipTaper: 0.24,
      asymmetry: 0.98,
      secondaryPosition: 0.5,
      secondaryLength: 0.45,
      secondaryAngle: 25,
      secondaryWidth: 1.0,
      secondaryShape: 'straight',
    },
    suggestedGuard: 'none',
    suggestedChipDensity: 0.12,
    suggestedChipDepth: 0.18,
  },
  scimitar: {
    id: 'scimitar',
    label: 'War Scimitar (Dao)',
    shortLabel: 'Scimitar',
    category: 'sword',
    inspiration: 'Katen Kyokotsu broad notched saber',
    blade: {
      length: 1.18,
      width: 0.165,
      thickness: 0.018,
      curvature: 0.22,
      tipTaper: 0.28,
      asymmetry: 0.96,
      secondaryPosition: 0.73,
      secondaryLength: 0.45,
      secondaryAngle: 25,
      secondaryWidth: 1.0,
      secondaryShape: 'curved',
    },
    suggestedGuard: 'diamond',
    suggestedChipDensity: 0.04,
    suggestedChipDepth: 0.08,
  },
  jagged: {
    id: 'jagged',
    label: 'Jagged Greatsword',
    shortLabel: 'Jagged',
    category: 'sword',
    inspiration: 'Nozarashi-style battle-worn edge',
    blade: {
      length: 1.56,
      width: 0.175,
      thickness: 0.022,
      curvature: 0.06,
      tipTaper: 0.22,
      asymmetry: 0.92,
      secondaryPosition: 0.5,
      secondaryLength: 0.45,
      secondaryAngle: 25,
      secondaryWidth: 1.0,
      secondaryShape: 'barbed',
    },
    suggestedGuard: 'spiked',
    suggestedChipDensity: 0.85,
    suggestedChipDepth: 0.78,
  },
  hooked: {
    id: 'hooked',
    label: 'Right-Angle Hooked',
    shortLabel: 'Hooked',
    category: 'exotic',
    inspiration: 'Wabisuke-style squared execution hook',
    blade: {
      length: 1.24,
      width: 0.068,
      thickness: 0.015,
      curvature: 0.0,
      tipTaper: 0.12,
      asymmetry: 0.9,
      secondaryPosition: 0.64,
      secondaryLength: 0.42,
      secondaryAngle: 0,
      secondaryWidth: 1.05,
      secondaryShape: 'straight',
    },
    suggestedGuard: 'octagonal',
    suggestedChipDensity: 0.04,
    suggestedChipDepth: 0.08,
  },
  branched: {
    id: 'branched',
    label: 'Forked Branch Blade',
    shortLabel: 'Branched',
    category: 'exotic',
    inspiration: 'Sogyo no Kotowari rear-hooked blade',
    blade: {
      length: 1.08,
      width: 0.056,
      thickness: 0.013,
      curvature: 0.035,
      tipTaper: 0.2,
      asymmetry: 0.85,
      secondaryPosition: 0.52,
      secondaryLength: 0.44,
      secondaryAngle: 55,
      secondaryWidth: 0.85,
      secondaryShape: 'straight',
    },
    suggestedGuard: 'octagonal',
    suggestedChipDensity: 0.03,
    suggestedChipDepth: 0.06,
  },
  twin_prong: {
    id: 'twin_prong',
    label: 'Twin-Pronged Spear',
    shortLabel: 'Twin-Prong',
    category: 'exotic',
    inspiration: 'Split dual-tine spirit blade',
    blade: {
      length: 1.38,
      width: 0.085,
      thickness: 0.014,
      curvature: 0.0,
      tipTaper: 0.26,
      asymmetry: 0.1,
      secondaryPosition: 0.24,
      secondaryLength: 0.76,
      secondaryAngle: 24,
      secondaryWidth: 0.92,
      secondaryShape: 'curved',
    },
    suggestedGuard: 'cross',
    suggestedChipDensity: 0.08,
    suggestedChipDepth: 0.12,
  },
  scythe: {
    id: 'scythe',
    label: 'Reaper Scythe',
    shortLabel: 'Scythe',
    category: 'polearm',
    inspiration: 'Long-shaft crescent war scythe',
    blade: {
      length: 1.56,
      width: 0.148,
      thickness: 0.018,
      curvature: 0.24,
      tipTaper: 0.36,
      asymmetry: 0.95,
      secondaryPosition: 0.82,
      secondaryLength: 0.58,
      secondaryAngle: 24,
      secondaryWidth: 1.0,
      secondaryShape: 'curved',
    },
    suggestedGuard: 'none',
    suggestedChipDensity: 0.05,
    suggestedChipDepth: 0.1,
  },
  twin_scythe: {
    id: 'twin_scythe',
    label: 'Twin-Crescent Scythe',
    shortLabel: 'Twin Scythe',
    category: 'polearm',
    inspiration: 'Kazeshini opposing crescent scythes',
    blade: {
      length: 1.32,
      width: 0.118,
      thickness: 0.015,
      curvature: 0.22,
      tipTaper: 0.38,
      asymmetry: 0.94,
      secondaryPosition: 0.64,
      secondaryLength: 0.44,
      secondaryAngle: 22,
      secondaryWidth: 1.0,
      secondaryShape: 'curved',
    },
    suggestedGuard: 'none',
    suggestedChipDensity: 0.02,
    suggestedChipDepth: 0.05,
  },
  naginata: {
    id: 'naginata',
    label: 'Naginata Glaive',
    shortLabel: 'Naginata',
    category: 'polearm',
    inspiration: 'Polearm glaive with sweeping blade',
    blade: {
      length: 1.78,
      width: 0.095,
      thickness: 0.016,
      curvature: 0.14,
      tipTaper: 0.24,
      asymmetry: 0.88,
      secondaryPosition: 0.54,
      secondaryLength: 0.48,
      secondaryAngle: 18,
      secondaryWidth: 1.0,
      secondaryShape: 'curved',
    },
    suggestedGuard: 'none',
    suggestedChipDensity: 0.04,
    suggestedChipDepth: 0.08,
  },
  double_blade: {
    id: 'double_blade',
    label: 'Double-Ended Twinblade',
    shortLabel: 'Twinblade',
    category: 'polearm',
    inspiration: 'Dual opposing symmetrical blades',
    blade: {
      length: 1.48,
      width: 0.064,
      thickness: 0.014,
      curvature: 0.06,
      tipTaper: 0.22,
      asymmetry: 0.65,
      secondaryPosition: 0.5,
      secondaryLength: 0.52,
      secondaryAngle: 0,
      secondaryWidth: 1.0,
      secondaryShape: 'straight',
    },
    suggestedGuard: 'diamond',
    suggestedChipDensity: 0.05,
    suggestedChipDepth: 0.08,
  },
};

export function createDefaultWeaponConfig(): WeaponConfig {
  const baseGuard: GuardParams = {
    shape: 'octagonal',
    scale: 1.0,
    thickness: 0.011,
  };
  const baseHilt: HiltParams = {
    length: 0.3,
    curve: 0.012,
    wrapPattern: 'diamond',
    pommelAttachment: 'ring',
    hiltStyle: 'auto',
  };
  const baseColors: WeaponColors = {
    bladeSteel: '#d4dae4',
    edgeGlow: '#38bdf8',
    guardMetal: '#272a33',
    hiltWrap: '#b91c1c',
    samegawa: '#f3f1ea',
  };
  const baseSurface: SurfaceDetailParams = {
    chipDensity: 0.08,
    chipDepth: 0.12,
    battleScratches: 0.22,
    hamonPattern: 'wavy',
    bladePattern: 'clean',
  };

  return {
    schemaVersion: '1.0.0',
    name: 'Kurogane Zanpakuto',
    seed: 1337,
    pivotOrigin: [0, 0, 0],
    activeState: 'sealed',
    baseTheme: {
      colors: { ...baseColors },
      hilt: { ...baseHilt },
      guard: { ...baseGuard },
      surface: { ...baseSurface },
    },
    states: {
      sealed: {
        archetype: 'katana',
        blade: { ...BLADE_ARCHETYPE_PRESETS.katana.blade },
        guardOverride: { enabled: false, params: { ...baseGuard } },
        hiltOverride: { enabled: false, params: { ...baseHilt } },
        colorOverride: { enabled: false, colors: { ...baseColors } },
        surfaceOverride: { enabled: false, params: { ...baseSurface } },
        modifiers: {
          dualWield: false,
          floatingRings: 0,
          ringRadius: 0.22,
          energyAuraEdge: false,
          auraIntensity: 0.8,
          bladeBandages: false,
          chainAttachments: false,
          chainLength: 0.45,
          scaleMultiplier: 1.0,
        },
      },
      shikai: {
        archetype: 'cleaver',
        blade: { ...BLADE_ARCHETYPE_PRESETS.cleaver.blade },
        guardOverride: {
          enabled: false,
          params: { shape: 'none', scale: 1.0, thickness: 0.012 },
        },
        hiltOverride: {
          enabled: false,
          params: { ...baseHilt, length: 0.38 },
        },
        colorOverride: {
          enabled: false,
          colors: { ...baseColors },
        },
        surfaceOverride: {
          enabled: false,
          params: { ...baseSurface, chipDensity: 0.25, chipDepth: 0.3, bladePattern: 'two_tone' },
        },
        modifiers: {
          dualWield: false,
          floatingRings: 0,
          ringRadius: 0.26,
          energyAuraEdge: false,
          auraIntensity: 0.9,
          bladeBandages: true,
          chainAttachments: false,
          chainLength: 0.55,
          scaleMultiplier: 1.05,
        },
      },
      bankai: {
        archetype: 'scythe',
        blade: { ...BLADE_ARCHETYPE_PRESETS.scythe.blade, length: 1.66, width: 0.16 },
        guardOverride: {
          enabled: false,
          params: { shape: 'spiked', scale: 1.45, thickness: 0.016 },
        },
        hiltOverride: {
          enabled: false,
          params: { ...baseHilt, length: 0.44, pommelAttachment: 'chain' },
        },
        colorOverride: {
          enabled: false,
          colors: { ...baseColors },
        },
        surfaceOverride: {
          enabled: false,
          params: { ...baseSurface, chipDensity: 0.2, chipDepth: 0.25, hamonPattern: 'flame', bladePattern: 'cracked' },
        },
        modifiers: {
          dualWield: false,
          floatingRings: 3,
          ringRadius: 0.32,
          energyAuraEdge: true,
          auraIntensity: 1.15,
          bladeBandages: false,
          chainAttachments: true,
          chainLength: 0.62,
          scaleMultiplier: 1.12,
        },
      },
    },
  };
}

/**
 * Curated Bleach-inspired templates showcasing wildly diverse bladed Zanpakuto archetypes
 * including Kazeshini twin scythes, Katen Kyokotsu dual scimitars, and Sogyo no Kotowari talisman blades.
 */
export const STARTER_TEMPLATES: Record<string, () => WeaponConfig> = {
  kurogane: createDefaultWeaponConfig,
  kazeshini: () => {
    const cfg = createDefaultWeaponConfig();
    cfg.name = 'Kazeshini Twin Scythes';
    cfg.baseTheme.colors = {
      bladeSteel: '#222631',
      edgeGlow: '#2dd4bf',
      guardMetal: '#181c24',
      hiltWrap: '#1f2937',
      samegawa: '#d1fae5',
    };
    cfg.baseTheme.hilt = {
      length: 0.34,
      curve: 0,
      wrapPattern: 'cord_rings',
      pommelAttachment: 'chain',
      hiltStyle: 'auto',
    };
    cfg.baseTheme.guard = { shape: 'none', scale: 1.0, thickness: 0.01 };
    cfg.baseTheme.surface = {
      chipDensity: 0.02,
      chipDepth: 0.04,
      battleScratches: 0.15,
      hamonPattern: 'none',
      bladePattern: 'two_tone',
    };
    cfg.states.shikai.archetype = 'twin_scythe';
    cfg.states.shikai.blade = { ...BLADE_ARCHETYPE_PRESETS.twin_scythe.blade, length: 1.32, width: 0.12 };
    cfg.states.shikai.modifiers = {
      dualWield: true,
      floatingRings: 0,
      ringRadius: 0.25,
      energyAuraEdge: true,
      auraIntensity: 0.9,
      bladeBandages: false,
      chainAttachments: true,
      chainLength: 0.58,
      scaleMultiplier: 1.0,
    };
    cfg.states.bankai.archetype = 'scythe';
    cfg.states.bankai.blade = { ...BLADE_ARCHETYPE_PRESETS.scythe.blade, length: 1.72, width: 0.18 };
    cfg.states.bankai.modifiers = {
      dualWield: false,
      floatingRings: 2,
      ringRadius: 0.36,
      energyAuraEdge: true,
      auraIntensity: 1.35,
      bladeBandages: false,
      chainAttachments: true,
      chainLength: 0.78,
      scaleMultiplier: 1.14,
    };
    return cfg;
  },
  katen: () => {
    const cfg = createDefaultWeaponConfig();
    cfg.name = 'Katen Kyokotsu Pair';
    cfg.baseTheme.colors = {
      bladeSteel: '#1b1d24',
      edgeGlow: '#f43f5e',
      guardMetal: '#c9a24b',
      hiltWrap: '#1f2330',
      samegawa: '#f5efe2',
    };
    cfg.baseTheme.hilt = {
      length: 0.32,
      curve: 0.015,
      wrapPattern: 'diamond',
      pommelAttachment: 'double_tassel',
      hiltStyle: 'auto',
    };
    cfg.baseTheme.guard = { shape: 'diamond', scale: 1.1, thickness: 0.011 };
    cfg.baseTheme.surface = {
      chipDensity: 0.03,
      chipDepth: 0.06,
      battleScratches: 0.12,
      hamonPattern: 'none',
      bladePattern: 'two_tone',
    };
    cfg.states.shikai.archetype = 'scimitar';
    cfg.states.shikai.blade = { ...BLADE_ARCHETYPE_PRESETS.scimitar.blade, length: 1.24, width: 0.185 };
    cfg.states.shikai.modifiers = {
      dualWield: true,
      floatingRings: 0,
      ringRadius: 0.25,
      energyAuraEdge: false,
      auraIntensity: 0.85,
      bladeBandages: false,
      chainAttachments: false,
      chainLength: 0.45,
      scaleMultiplier: 1.02,
    };
    cfg.states.bankai.archetype = 'scimitar';
    cfg.states.bankai.blade = { ...BLADE_ARCHETYPE_PRESETS.scimitar.blade, length: 1.48, width: 0.22 };
    cfg.states.bankai.modifiers = {
      dualWield: true,
      floatingRings: 3,
      ringRadius: 0.32,
      energyAuraEdge: true,
      auraIntensity: 1.15,
      bladeBandages: false,
      chainAttachments: false,
      chainLength: 0.5,
      scaleMultiplier: 1.1,
    };
    return cfg;
  },
  sogyo: () => {
    const cfg = createDefaultWeaponConfig();
    cfg.name = 'Sogyo no Kotowari';
    cfg.baseTheme.colors = {
      bladeSteel: '#e2e8f0',
      edgeGlow: '#38bdf8',
      guardMetal: '#b58d3d',
      hiltWrap: '#7f1d1d',
      samegawa: '#f8fafc',
    };
    cfg.baseTheme.hilt = {
      length: 0.3,
      curve: 0.008,
      wrapPattern: 'diamond',
      pommelAttachment: 'ofuda_chain',
      hiltStyle: 'auto',
    };
    cfg.baseTheme.guard = { shape: 'petal', scale: 1.05, thickness: 0.01 };
    cfg.baseTheme.surface = {
      chipDensity: 0.02,
      chipDepth: 0.05,
      battleScratches: 0.1,
      hamonPattern: 'wavy',
      bladePattern: 'runes',
    };
    cfg.states.shikai.archetype = 'branched';
    cfg.states.shikai.blade = { ...BLADE_ARCHETYPE_PRESETS.branched.blade, length: 1.16, width: 0.062 };
    cfg.states.shikai.modifiers = {
      dualWield: true,
      floatingRings: 0,
      ringRadius: 0.24,
      energyAuraEdge: false,
      auraIntensity: 0.85,
      bladeBandages: false,
      chainAttachments: false,
      chainLength: 0.52,
      scaleMultiplier: 1.0,
    };
    cfg.states.bankai.archetype = 'branched';
    cfg.states.bankai.blade = { ...BLADE_ARCHETYPE_PRESETS.branched.blade, length: 1.42, width: 0.082 };
    cfg.states.bankai.modifiers = {
      dualWield: true,
      floatingRings: 4,
      ringRadius: 0.3,
      energyAuraEdge: true,
      auraIntensity: 1.2,
      bladeBandages: false,
      chainAttachments: false,
      chainLength: 0.65,
      scaleMultiplier: 1.12,
    };
    return cfg;
  },
  zangetsu: () => {
    const cfg = createDefaultWeaponConfig();
    cfg.name = 'Zangetsu Executioner';
    cfg.baseTheme.colors = {
      bladeSteel: '#20242e',
      edgeGlow: '#38bdf8',
      guardMetal: '#181a20',
      hiltWrap: '#e5e7eb',
      samegawa: '#111318',
    };
    cfg.baseTheme.hilt = {
      length: 0.34,
      curve: 0.0,
      wrapPattern: 'bandages',
      pommelAttachment: 'tassel',
      hiltStyle: 'auto',
    };
    cfg.baseTheme.guard = { shape: 'swirl', scale: 1.2, thickness: 0.012 };
    cfg.baseTheme.surface = {
      chipDensity: 0.08,
      chipDepth: 0.12,
      battleScratches: 0.2,
      hamonPattern: 'straight',
      bladePattern: 'two_tone',
    };
    cfg.states.shikai.archetype = 'cleaver';
    cfg.states.shikai.blade = { ...BLADE_ARCHETYPE_PRESETS.cleaver.blade, length: 1.56, width: 0.26 };
    cfg.states.shikai.guardOverride = {
      enabled: true,
      params: { shape: 'none', scale: 1.0, thickness: 0.01 },
    };
    cfg.states.shikai.modifiers.bladeBandages = true;
    cfg.states.bankai.archetype = 'nodachi';
    cfg.states.bankai.blade = {
      ...BLADE_ARCHETYPE_PRESETS.nodachi.blade,
      length: 1.52,
      width: 0.056,
      thickness: 0.013,
      curvature: 0.035,
      tipTaper: 0.16,
      asymmetry: 0.88,
    };
    cfg.states.bankai.modifiers = {
      dualWield: false,
      floatingRings: 0,
      ringRadius: 0.25,
      energyAuraEdge: true,
      auraIntensity: 1.25,
      bladeBandages: false,
      chainAttachments: true,
      chainLength: 0.68,
      scaleMultiplier: 1.08,
    };
    return cfg;
  },
  wabisuke: () => {
    const cfg = createDefaultWeaponConfig();
    cfg.name = 'Wabisuke Execution Hook';
    cfg.baseTheme.colors = {
      bladeSteel: '#dce3ee',
      edgeGlow: '#f59e0b',
      guardMetal: '#b48a3c',
      hiltWrap: '#1e3a5f',
      samegawa: '#f4f0e4',
    };
    cfg.baseTheme.guard = { shape: 'octagonal', scale: 1.05, thickness: 0.01 };
    cfg.baseTheme.surface = {
      chipDensity: 0.04,
      chipDepth: 0.08,
      battleScratches: 0.15,
      hamonPattern: 'straight',
      bladePattern: 'damascus',
    };
    cfg.states.shikai.archetype = 'hooked';
    cfg.states.shikai.blade = { ...BLADE_ARCHETYPE_PRESETS.hooked.blade };
    cfg.states.shikai.modifiers.bladeBandages = false;
    cfg.states.bankai.archetype = 'hooked';
    cfg.states.bankai.blade = {
      ...BLADE_ARCHETYPE_PRESETS.hooked.blade,
      length: 1.62,
      width: 0.092,
      thickness: 0.02,
    };
    cfg.states.bankai.modifiers = {
      dualWield: false,
      floatingRings: 4,
      ringRadius: 0.34,
      energyAuraEdge: true,
      auraIntensity: 1.0,
      bladeBandages: false,
      chainAttachments: true,
      chainLength: 0.58,
      scaleMultiplier: 1.12,
    };
    return cfg;
  },
};

/**
 * Enforces the Sealed -> Shikai -> Bankai Design Inheritance Rule.
 */
export function resolveWeaponParams(
  config: WeaponConfig,
  stateOverride?: TransformationState,
): ResolvedWeaponParams {
  const state = stateOverride ?? config.activeState;
  const st = config.states[state];
  const isBase = state === 'sealed';

  const guardInherited = isBase || !st.guardOverride.enabled;
  const hiltInherited = isBase || !st.hiltOverride.enabled;
  const colorsInherited = isBase || !st.colorOverride.enabled;
  const surfaceInherited = isBase || !st.surfaceOverride.enabled;

  const scale = isBase ? 1.0 : st.modifiers.scaleMultiplier;

  return {
    state,
    seed: config.seed,
    archetype: st.archetype,
    blade: {
      length: st.blade.length * scale,
      width: st.blade.width * Math.pow(scale, 0.7),
      thickness: st.blade.thickness * Math.pow(scale, 0.55),
      curvature: st.blade.curvature * scale,
      tipTaper: st.blade.tipTaper,
      asymmetry: st.blade.asymmetry,
      secondaryPosition: st.blade.secondaryPosition,
      secondaryLength: st.blade.secondaryLength,
      secondaryAngle: st.blade.secondaryAngle,
      secondaryWidth: st.blade.secondaryWidth,
      secondaryShape: st.blade.secondaryShape,
    },
    surface: surfaceInherited ? { ...config.baseTheme.surface } : { ...st.surfaceOverride.params },
    guard: guardInherited ? { ...config.baseTheme.guard } : { ...st.guardOverride.params },
    hilt: hiltInherited ? { ...config.baseTheme.hilt } : { ...st.hiltOverride.params },
    colors: colorsInherited ? { ...config.baseTheme.colors } : { ...st.colorOverride.colors },
    modifiers: isBase
      ? {
          dualWield: false,
          floatingRings: 0,
          ringRadius: 0.22,
          energyAuraEdge: false,
          auraIntensity: 0,
          bladeBandages: false,
          chainAttachments: false,
          chainLength: 0,
          scaleMultiplier: 1.0,
        }
      : { ...st.modifiers },
    inheritance: {
      guardInherited,
      hiltInherited,
      colorsInherited,
      surfaceInherited,
    },
  };
}

/**
 * Validates and normalizes an imported weaponConfig JSON string.
 */
export function parseWeaponConfigJson(raw: string): WeaponConfig {
  const parsed = JSON.parse(raw) as Partial<WeaponConfig>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid JSON structure: expected a weapon configuration object.');
  }
  if (!parsed.baseTheme || !parsed.states || !parsed.states.sealed || !parsed.states.shikai || !parsed.states.bankai) {
    throw new Error('Missing required weaponConfig fields (baseTheme or states).');
  }
  const fallback = createDefaultWeaponConfig();
  return {
    ...fallback,
    ...parsed,
    schemaVersion: '1.0.0',
    pivotOrigin: [0, 0, 0],
    baseTheme: {
      colors: { ...fallback.baseTheme.colors, ...parsed.baseTheme.colors },
      hilt: { ...fallback.baseTheme.hilt, ...parsed.baseTheme.hilt },
      guard: { ...fallback.baseTheme.guard, ...parsed.baseTheme.guard },
      surface: { ...fallback.baseTheme.surface, ...parsed.baseTheme.surface },
    },
    states: {
      sealed: {
        ...fallback.states.sealed,
        ...parsed.states.sealed,
        blade: { ...fallback.states.sealed.blade, ...parsed.states.sealed.blade },
        modifiers: { ...fallback.states.sealed.modifiers, ...parsed.states.sealed.modifiers },
      },
      shikai: {
        ...fallback.states.shikai,
        ...parsed.states.shikai,
        blade: { ...fallback.states.shikai.blade, ...parsed.states.shikai.blade },
        modifiers: { ...fallback.states.shikai.modifiers, ...parsed.states.shikai.modifiers },
      },
      bankai: {
        ...fallback.states.bankai,
        ...parsed.states.bankai,
        blade: { ...fallback.states.bankai.blade, ...parsed.states.bankai.blade },
        modifiers: { ...fallback.states.bankai.modifiers, ...parsed.states.bankai.modifiers },
      },
    },
  };
}
