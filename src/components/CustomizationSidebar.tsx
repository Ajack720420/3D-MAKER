import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Dices, Lock, RotateCcw, Unlock } from 'lucide-react';
import { resolveEffectiveHiltStyle } from '../zanpakuto/proceduralMath';
import {
  BLADE_ARCHETYPE_PRESETS,
  BladeArchetype,
  BladeGeometryParams,
  BladePattern,
  GuardParams,
  GuardShape,
  HamonPattern,
  HiltParams,
  HiltStyle,
  PommelAttachment,
  ResolvedWeaponParams,
  SecondaryBladeShape,
  StateModifiers,
  SurfaceDetailParams,
  TransformationState,
  WeaponColors,
  WeaponConfig,
  WrapPattern,
} from '../zanpakuto/types';

export type SidebarSectionId = 'blade' | 'surface' | 'guardHilt' | 'colors' | 'modifiers';

interface CustomizationSidebarProps {
  config: WeaponConfig;
  resolved: ResolvedWeaponParams;
  darkBackdrop: boolean;
  onChangeConfig: (updater: (prev: WeaponConfig) => WeaponConfig) => void;
  onSelectState: (state: TransformationState) => void;
  onLoadTemplate: (templateKey: string) => void;
  onRandomize: () => void;
}

interface SliderRowProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  formatValue?: (v: number) => string;
  disabled?: boolean;
  darkBackdrop: boolean;
  onChange: (value: number) => void;
}

const SliderRow: React.FC<SliderRowProps> = ({
  id,
  label,
  value,
  min,
  max,
  step,
  unit = '',
  formatValue,
  disabled,
  darkBackdrop,
  onChange,
}) => {
  const display = formatValue ? formatValue(value) : `${value.toFixed(step < 0.01 ? 3 : 2)}${unit}`;
  return (
    <div className={`space-y-1.5 ${disabled ? 'opacity-50' : ''}`}>
      <div className="flex items-center justify-between gap-2 text-xs">
        <label htmlFor={id} className={darkBackdrop ? 'text-zinc-300 font-medium' : 'text-zinc-700 font-medium'}>
          {label}
        </label>
        <span className={`font-mono text-[11px] ${darkBackdrop ? 'text-zinc-400' : 'text-zinc-600'}`}>
          {display}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className={`zan-slider ${darkBackdrop ? 'bg-zinc-800' : 'bg-zinc-300'}`}
      />
    </div>
  );
};

interface ColorRowProps {
  id: string;
  label: string;
  value: string;
  disabled?: boolean;
  darkBackdrop: boolean;
  onChange: (hex: string) => void;
}

const ColorRow: React.FC<ColorRowProps> = ({
  id,
  label,
  value,
  disabled,
  darkBackdrop,
  onChange,
}) => (
  <div className={`flex items-center justify-between gap-3 ${disabled ? 'opacity-50' : ''}`}>
    <label htmlFor={id} className={`text-xs font-medium ${darkBackdrop ? 'text-zinc-300' : 'text-zinc-700'}`}>
      {label}
    </label>
    <div className="flex items-center gap-2">
      <span className={`font-mono text-[11px] uppercase ${darkBackdrop ? 'text-zinc-400' : 'text-zinc-600'}`}>
        {value}
      </span>
      <input
        id={id}
        type="color"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={`w-7 h-7 rounded border p-0.5 cursor-pointer disabled:cursor-not-allowed ${
          darkBackdrop ? 'bg-zinc-900 border-zinc-700' : 'bg-white border-zinc-300'
        }`}
      />
    </div>
  </div>
);

interface InheritanceBannerProps {
  inherited: boolean;
  label: string;
  darkBackdrop: boolean;
  onToggleOverride: () => void;
}

const InheritanceBanner: React.FC<InheritanceBannerProps> = ({
  inherited,
  label,
  darkBackdrop,
  onToggleOverride,
}) => (
  <div
    className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded border text-xs ${
      darkBackdrop
        ? 'bg-[#0c0e13] border-zinc-800 text-zinc-300'
        : 'bg-zinc-100 border-zinc-200 text-zinc-700'
    }`}
  >
    <div className="flex items-center gap-1.5 min-w-0">
      {inherited ? (
        <Lock className="w-3.5 h-3.5 text-sky-500 shrink-0" aria-hidden="true" />
      ) : (
        <Unlock className="w-3.5 h-3.5 text-red-500 shrink-0" aria-hidden="true" />
      )}
      <span className="truncate">
        {inherited ? `${label} inherited from Sealed` : `Custom ${label.toLowerCase()} override active`}
      </span>
    </div>
    <button
      type="button"
      onClick={onToggleOverride}
      className={`px-2 py-1 text-[11px] font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
        inherited
          ? darkBackdrop
            ? 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
            : 'bg-white border border-zinc-300 text-zinc-800 hover:bg-zinc-50'
          : 'bg-red-600 text-white hover:bg-red-500'
      }`}
    >
      {inherited ? 'Override' : 'Relock'}
    </button>
  </div>
);

export const CustomizationSidebar: React.FC<CustomizationSidebarProps> = ({
  config,
  resolved,
  darkBackdrop,
  onChangeConfig,
  onSelectState,
  onLoadTemplate,
  onRandomize,
}) => {
  const [openSections, setOpenSections] = useState<Record<SidebarSectionId, boolean>>({
    blade: true,
    surface: true,
    guardHilt: true,
    colors: false,
    modifiers: true,
  });

  const activeState = config.activeState;
  const isBaseState = activeState === 'sealed';

  const toggleSection = (id: SidebarSectionId) => {
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Updaters
  const updateBlade = (patch: Partial<BladeGeometryParams>) => {
    onChangeConfig((prev) => ({
      ...prev,
      states: {
        ...prev.states,
        [prev.activeState]: {
          ...prev.states[prev.activeState],
          blade: { ...prev.states[prev.activeState].blade, ...patch },
        },
      },
    }));
  };

  const applyArchetypePreset = (archetype: BladeArchetype) => {
    const preset = BLADE_ARCHETYPE_PRESETS[archetype];
    onChangeConfig((prev) => {
      const st = prev.states[prev.activeState];
      const nextState = {
        ...st,
        archetype,
        blade: { ...preset.blade },
      };

      // When choosing Jagged in base or overridden surface, bump chips gently if currently low
      const nextBaseTheme = { ...prev.baseTheme };
      if (prev.activeState === 'sealed' && preset.suggestedChipDensity !== undefined) {
        nextBaseTheme.surface = {
          ...nextBaseTheme.surface,
          chipDensity: preset.suggestedChipDensity,
          chipDepth: preset.suggestedChipDepth ?? nextBaseTheme.surface.chipDepth,
        };
      }

      return {
        ...prev,
        baseTheme: nextBaseTheme,
        states: {
          ...prev.states,
          [prev.activeState]: nextState,
        },
      };
    });
  };

  const updateSurface = (patch: Partial<SurfaceDetailParams>) => {
    onChangeConfig((prev) => {
      if (prev.activeState === 'sealed' || !prev.states[prev.activeState].surfaceOverride.enabled) {
        return {
          ...prev,
          baseTheme: {
            ...prev.baseTheme,
            surface: { ...prev.baseTheme.surface, ...patch },
          },
        };
      }
      const st = prev.states[prev.activeState];
      return {
        ...prev,
        states: {
          ...prev.states,
          [prev.activeState]: {
            ...st,
            surfaceOverride: {
              ...st.surfaceOverride,
              params: { ...st.surfaceOverride.params, ...patch },
            },
          },
        },
      };
    });
  };

  const updateGuard = (patch: Partial<GuardParams>) => {
    onChangeConfig((prev) => {
      if (prev.activeState === 'sealed' || !prev.states[prev.activeState].guardOverride.enabled) {
        return {
          ...prev,
          baseTheme: {
            ...prev.baseTheme,
            guard: { ...prev.baseTheme.guard, ...patch },
          },
        };
      }
      const st = prev.states[prev.activeState];
      return {
        ...prev,
        states: {
          ...prev.states,
          [prev.activeState]: {
            ...st,
            guardOverride: {
              ...st.guardOverride,
              params: { ...st.guardOverride.params, ...patch },
            },
          },
        },
      };
    });
  };

  const updateHilt = (patch: Partial<HiltParams>) => {
    onChangeConfig((prev) => {
      if (prev.activeState === 'sealed' || !prev.states[prev.activeState].hiltOverride.enabled) {
        return {
          ...prev,
          baseTheme: {
            ...prev.baseTheme,
            hilt: { ...prev.baseTheme.hilt, ...patch },
          },
        };
      }
      const st = prev.states[prev.activeState];
      return {
        ...prev,
        states: {
          ...prev.states,
          [prev.activeState]: {
            ...st,
            hiltOverride: {
              ...st.hiltOverride,
              params: { ...st.hiltOverride.params, ...patch },
            },
          },
        },
      };
    });
  };

  const updateColors = (patch: Partial<WeaponColors>) => {
    onChangeConfig((prev) => {
      if (prev.activeState === 'sealed' || !prev.states[prev.activeState].colorOverride.enabled) {
        return {
          ...prev,
          baseTheme: {
            ...prev.baseTheme,
            colors: { ...prev.baseTheme.colors, ...patch },
          },
        };
      }
      const st = prev.states[prev.activeState];
      return {
        ...prev,
        states: {
          ...prev.states,
          [prev.activeState]: {
            ...st,
            colorOverride: {
              ...st.colorOverride,
              colors: { ...st.colorOverride.colors, ...patch },
            },
          },
        },
      };
    });
  };

  const updateModifiers = (patch: Partial<StateModifiers>) => {
    onChangeConfig((prev) => {
      const st = prev.states[prev.activeState];
      return {
        ...prev,
        states: {
          ...prev.states,
          [prev.activeState]: {
            ...st,
            modifiers: { ...st.modifiers, ...patch },
          },
        },
      };
    });
  };

  const toggleOverride = (
    key: 'guardOverride' | 'hiltOverride' | 'colorOverride' | 'surfaceOverride',
  ) => {
    onChangeConfig((prev) => {
      const st = prev.states[prev.activeState];
      const current = st[key];
      const nextEnabled = !current.enabled;

      // Seed override from baseTheme when first unlocked so values don't jump unexpectedly
      let nextField = { ...current, enabled: nextEnabled };
      if (nextEnabled) {
        if (key === 'guardOverride') {
          nextField = { enabled: true, params: { ...prev.baseTheme.guard } } as typeof current;
        } else if (key === 'hiltOverride') {
          nextField = { enabled: true, params: { ...prev.baseTheme.hilt } } as typeof current;
        } else if (key === 'colorOverride') {
          nextField = { enabled: true, colors: { ...prev.baseTheme.colors } } as typeof current;
        } else if (key === 'surfaceOverride') {
          nextField = { enabled: true, params: { ...prev.baseTheme.surface } } as typeof current;
        }
      }

      return {
        ...prev,
        states: {
          ...prev.states,
          [prev.activeState]: {
            ...st,
            [key]: nextField,
          },
        },
      };
    });
  };

  const sectionHeaderClass = `w-full flex items-center justify-between px-4 py-3 text-left text-xs font-semibold tracking-wide transition-colors cursor-pointer ${
    darkBackdrop
      ? 'text-zinc-100 hover:bg-zinc-800/70'
      : 'text-zinc-900 hover:bg-zinc-100'
  }`;

  const segButtonClass = (active: boolean) =>
    `px-2.5 py-1.5 text-xs font-medium rounded border transition-colors text-center cursor-pointer whitespace-nowrap ${
      active
        ? 'bg-red-600 border-red-600 text-white'
        : darkBackdrop
          ? 'bg-[#0d1016] border-zinc-800 text-zinc-300 hover:border-zinc-600 hover:text-white'
          : 'bg-white border-zinc-300 text-zinc-700 hover:border-zinc-400 hover:text-zinc-950'
    }`;

  const currentBlade = config.states[activeState].blade;
  const currentArchetype = config.states[activeState].archetype;
  const currentModifiers = config.states[activeState].modifiers;

  return (
    <aside
      aria-label="Weapon customization inspector"
      className={`w-full sm:w-[348px] shrink-0 flex flex-col border-l overflow-hidden z-10 ${
        darkBackdrop
          ? 'bg-[#12151c] border-zinc-800 text-zinc-100'
          : 'bg-[#f8f9fb] border-zinc-200 text-zinc-900'
      }`}
    >
      {/* Weapon Identity & Starter Templates */}
      <div
        className={`p-4 space-y-3 border-b ${
          darkBackdrop ? 'border-zinc-800' : 'border-zinc-200'
        }`}
      >
        <div className="space-y-1">
          <label
            htmlFor="weapon-name-input"
            className={`block text-[11px] font-medium ${
              darkBackdrop ? 'text-zinc-400' : 'text-zinc-600'
            }`}
          >
            Weapon Name
          </label>
          <input
            id="weapon-name-input"
            type="text"
            value={config.name}
            onChange={(e) =>
              onChangeConfig((prev) => ({ ...prev, name: e.target.value }))
            }
            className={`w-full px-2.5 py-1.5 text-sm font-medium rounded border focus:outline-none focus:border-red-500 ${
              darkBackdrop
                ? 'bg-[#0b0d12] border-zinc-800 text-zinc-100'
                : 'bg-white border-zinc-300 text-zinc-900'
            }`}
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span
              className={`text-[11px] font-medium ${
                darkBackdrop ? 'text-zinc-400' : 'text-zinc-600'
              }`}
            >
              Starter Templates
            </span>
            <button
              type="button"
              onClick={onRandomize}
              className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded border transition-colors cursor-pointer ${
                darkBackdrop
                  ? 'border-red-500/40 bg-red-500/15 text-red-300 hover:bg-red-500/25'
                  : 'border-red-300 bg-red-50 text-red-700 hover:bg-red-100'
              }`}
            >
              <Dices className="w-3 h-3" aria-hidden="true" />
              <span>Randomize Blade</span>
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                ['kurogane', 'Kurogane'],
                ['kazeshini', 'Kazeshini'],
                ['katen', 'Katen'],
                ['sogyo', 'Sogyo'],
                ['zangetsu', 'Zangetsu'],
                ['wabisuke', 'Wabisuke'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => onLoadTemplate(key)}
                className={`px-2 py-1 text-[11px] font-medium rounded border transition-colors cursor-pointer whitespace-nowrap truncate ${
                  darkBackdrop
                    ? 'bg-[#0b0d12] border-zinc-800 text-zinc-300 hover:border-zinc-600 hover:text-white'
                    : 'bg-white border-zinc-300 text-zinc-700 hover:border-zinc-400 hover:text-zinc-950'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Scrollable Accordion Controls */}
      <div className="flex-1 overflow-y-auto zan-scroll divide-y divide-zinc-800/60">
        {/* 1. Blade Archetype & Silhouette */}
        <section>
          <button
            type="button"
            aria-expanded={openSections.blade}
            onClick={() => toggleSection('blade')}
            className={sectionHeaderClass}
          >
            <span>Blade Archetype &amp; Silhouette</span>
            {openSections.blade ? (
              <ChevronDown className="w-4 h-4 opacity-70" aria-hidden="true" />
            ) : (
              <ChevronRight className="w-4 h-4 opacity-70" aria-hidden="true" />
            )}
          </button>

          {openSections.blade && (
            <div className="px-4 pb-4 pt-1 space-y-4">
              <div className="space-y-2.5" role="group" aria-label="Blade archetype presets">
                {(
                  [
                    ['sword', 'Swords & Sabers'],
                    ['exotic', 'Exotic & Forked'],
                    ['polearm', 'Scythes & Polearms'],
                  ] as const
                ).map(([cat, catLabel]) => (
                  <div key={cat} className="space-y-1">
                    <span
                      className={`block text-[11px] font-medium ${
                        darkBackdrop ? 'text-zinc-400' : 'text-zinc-600'
                      }`}
                    >
                      {catLabel}
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(Object.keys(BLADE_ARCHETYPE_PRESETS) as BladeArchetype[])
                        .filter((id) => BLADE_ARCHETYPE_PRESETS[id].category === cat)
                        .map((archId) => {
                          const preset = BLADE_ARCHETYPE_PRESETS[archId];
                          return (
                            <button
                              key={archId}
                              type="button"
                              aria-pressed={currentArchetype === archId}
                              onClick={() => applyArchetypePreset(archId)}
                              title={preset.inspiration}
                              className={`${segButtonClass(currentArchetype === archId)} px-1.5 text-[11px]`}
                            >
                              {preset.shortLabel}
                            </button>
                          );
                        })}
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between pt-0.5">
                  <span
                    className={`text-[11px] font-medium ${
                      darkBackdrop ? 'text-zinc-400' : 'text-zinc-600'
                    }`}
                  >
                    Primary Dimensions
                  </span>
                  <button
                    type="button"
                    onClick={() => updateBlade({ ...BLADE_ARCHETYPE_PRESETS[currentArchetype].blade })}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                      darkBackdrop
                        ? 'bg-[#0b0d12] border-zinc-800 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                        : 'bg-white border-zinc-300 text-zinc-600 hover:border-zinc-400 hover:text-zinc-900'
                    }`}
                    title="Reset blade & secondary dimensions to archetype preset"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    Reset
                  </button>
                </div>

                <SliderRow
                  id="blade-length"
                  label="Length"
                  value={currentBlade.length}
                  min={0.45}
                  max={2.4}
                  step={0.02}
                  unit="m"
                  darkBackdrop={darkBackdrop}
                  onChange={(length) => updateBlade({ length })}
                />
                <SliderRow
                  id="blade-width"
                  label="Width"
                  value={currentBlade.width}
                  min={0.025}
                  max={0.34}
                  step={0.005}
                  formatValue={(v) => `${Math.round(v * 1000)}mm`}
                  darkBackdrop={darkBackdrop}
                  onChange={(width) => updateBlade({ width })}
                />
                <SliderRow
                  id="blade-thickness"
                  label="Thickness"
                  value={currentBlade.thickness}
                  min={0.006}
                  max={0.042}
                  step={0.001}
                  formatValue={(v) => `${Math.round(v * 1000)}mm`}
                  darkBackdrop={darkBackdrop}
                  onChange={(thickness) => updateBlade({ thickness })}
                />
                <SliderRow
                  id="blade-curvature"
                  label="Curvature (Sori)"
                  value={currentBlade.curvature}
                  min={-0.12}
                  max={0.3}
                  step={0.005}
                  formatValue={(v) => `${Math.round(v * 1000)}mm`}
                  darkBackdrop={darkBackdrop}
                  onChange={(curvature) => updateBlade({ curvature })}
                />
                <SliderRow
                  id="blade-tip-taper"
                  label="Tip Taper"
                  value={currentBlade.tipTaper}
                  min={0.06}
                  max={0.5}
                  step={0.01}
                  formatValue={(v) => `${Math.round(v * 100)}%`}
                  darkBackdrop={darkBackdrop}
                  onChange={(tipTaper) => updateBlade({ tipTaper })}
                />
                <SliderRow
                  id="blade-asymmetry"
                  label="Asymmetry"
                  value={currentBlade.asymmetry}
                  min={0}
                  max={1}
                  step={0.02}
                  formatValue={(v) => `${Math.round(v * 100)}%`}
                  darkBackdrop={darkBackdrop}
                  onChange={(asymmetry) => updateBlade({ asymmetry })}
                />
              </div>

              {/* Contextual Secondary Blade / Fork / Hook / Polearm Head Controls */}
              {(currentArchetype === 'branched' ||
                currentArchetype === 'hooked' ||
                currentArchetype === 'twin_prong' ||
                currentArchetype === 'scythe' ||
                currentArchetype === 'twin_scythe' ||
                currentArchetype === 'naginata' ||
                currentArchetype === 'scimitar') &&
                (() => {
                  const metaMap: Record<
                    string,
                    {
                      title: string;
                      posLabel: string;
                      posMin: number;
                      posMax: number;
                      lenLabel?: string;
                      angleLabel?: string;
                      angleMin?: number;
                      angleMax?: number;
                      widthLabel?: string;
                      shapes?: Array<[SecondaryBladeShape, string]>;
                    }
                  > = {
                    branched: {
                      title: 'Secondary Branch Blade',
                      posLabel: 'Branch Height',
                      posMin: 0.16,
                      posMax: 0.84,
                      lenLabel: 'Branch Length',
                      angleLabel: 'Branch Angle',
                      angleMin: -65,
                      angleMax: 65,
                      widthLabel: 'Branch Width',
                      shapes: [
                        ['straight', 'Straight'],
                        ['curved', 'Curved'],
                        ['hooked', 'Hooked'],
                        ['barbed', 'Barbed'],
                      ],
                    },
                    hooked: {
                      title: 'Hooked Head Controls',
                      posLabel: 'Bend Height',
                      posMin: 0.3,
                      posMax: 0.85,
                      lenLabel: 'Hook Arm Length',
                      angleLabel: 'Hook Angle',
                      angleMin: -35,
                      angleMax: 45,
                      widthLabel: 'Hook Width',
                      shapes: [
                        ['straight', 'Squared 90°'],
                        ['curved', 'Sickle'],
                        ['hooked', 'Recurve'],
                        ['barbed', 'Beaked'],
                      ],
                    },
                    twin_prong: {
                      title: 'Twin-Prong Fork Controls',
                      posLabel: 'Split Height',
                      posMin: 0.12,
                      posMax: 0.72,
                      lenLabel: 'Prong Length',
                      angleLabel: 'Prong Spread',
                      angleMin: -15,
                      angleMax: 65,
                      widthLabel: 'Prong Width',
                      shapes: [
                        ['straight', 'Parallel'],
                        ['curved', 'Lyre Bow'],
                        ['hooked', 'Pincer'],
                        ['barbed', 'Barbed'],
                      ],
                    },
                    scythe: {
                      title: 'Scythe Blade Head',
                      posLabel: 'Head Height',
                      posMin: 0.45,
                      posMax: 0.9,
                      lenLabel: 'Blade Reach',
                      angleLabel: 'Sweep Angle',
                      angleMin: -20,
                      angleMax: 65,
                      widthLabel: 'Blade Width',
                      shapes: [
                        ['curved', 'Crescent'],
                        ['straight', 'Angular'],
                        ['hooked', 'Reaper Hook'],
                        ['barbed', 'Barbed'],
                      ],
                    },
                    twin_scythe: {
                      title: 'Twin-Crescent Head',
                      posLabel: 'Hub Height',
                      posMin: 0.38,
                      posMax: 0.82,
                      lenLabel: 'Crescent Reach',
                      angleLabel: 'Sweep Angle',
                      angleMin: -15,
                      angleMax: 60,
                      widthLabel: 'Blade Width',
                      shapes: [
                        ['curved', 'Crescent'],
                        ['straight', 'Angular'],
                        ['hooked', 'Reaper Hook'],
                        ['barbed', 'Barbed'],
                      ],
                    },
                    naginata: {
                      title: 'Glaive Blade Head',
                      posLabel: 'Shaft / Blade Split',
                      posMin: 0.28,
                      posMax: 0.76,
                      lenLabel: 'Glaive Length',
                      angleLabel: 'Curve Sweep',
                      angleMin: -25,
                      angleMax: 60,
                      widthLabel: 'Glaive Width',
                      shapes: [
                        ['curved', 'Sweeping'],
                        ['straight', 'Spear'],
                        ['hooked', 'Halberd'],
                        ['barbed', 'Guandao'],
                      ],
                    },
                    scimitar: {
                      title: 'Spine Notch Cutout',
                      posLabel: 'Notch Height',
                      posMin: 0.35,
                      posMax: 0.85,
                    },
                  };
                  const meta = metaMap[currentArchetype];
                  return (
                    <div
                      className={`p-3 rounded border space-y-3 ${
                        darkBackdrop
                          ? 'bg-[#0c0f15] border-zinc-800'
                          : 'bg-zinc-100/80 border-zinc-200'
                      }`}
                    >
                      <span
                        className={`block text-[11px] font-semibold tracking-wide ${
                          darkBackdrop ? 'text-zinc-200' : 'text-zinc-800'
                        }`}
                      >
                        {meta.title}
                      </span>

                      {meta.shapes && (
                        <div className="grid grid-cols-2 gap-1.5">
                          {meta.shapes.map(([shapeId, shapeLabel]) => (
                            <button
                              key={shapeId}
                              type="button"
                              onClick={() => updateBlade({ secondaryShape: shapeId })}
                              className={`${segButtonClass(currentBlade.secondaryShape === shapeId)} px-1.5 text-[11px]`}
                            >
                              {shapeLabel}
                            </button>
                          ))}
                        </div>
                      )}

                      <SliderRow
                        id="secondary-pos"
                        label={meta.posLabel}
                        value={currentBlade.secondaryPosition}
                        min={meta.posMin}
                        max={meta.posMax}
                        step={0.01}
                        formatValue={(v) => `${Math.round(v * 100)}%`}
                        darkBackdrop={darkBackdrop}
                        onChange={(secondaryPosition) => updateBlade({ secondaryPosition })}
                      />

                      {meta.lenLabel && (
                        <SliderRow
                          id="secondary-len"
                          label={meta.lenLabel}
                          value={currentBlade.secondaryLength}
                          min={0.18}
                          max={0.92}
                          step={0.02}
                          formatValue={(v) => `${Math.round(v * 100)}%`}
                          darkBackdrop={darkBackdrop}
                          onChange={(secondaryLength) => updateBlade({ secondaryLength })}
                        />
                      )}

                      {meta.angleLabel && (
                        <SliderRow
                          id="secondary-angle"
                          label={meta.angleLabel}
                          value={currentBlade.secondaryAngle}
                          min={meta.angleMin ?? -45}
                          max={meta.angleMax ?? 65}
                          step={1}
                          formatValue={(v) => `${Math.round(v)}°`}
                          darkBackdrop={darkBackdrop}
                          onChange={(secondaryAngle) => updateBlade({ secondaryAngle })}
                        />
                      )}

                      {meta.widthLabel && (
                        <SliderRow
                          id="secondary-width"
                          label={meta.widthLabel}
                          value={currentBlade.secondaryWidth}
                          min={0.4}
                          max={1.65}
                          step={0.05}
                          formatValue={(v) => `${Math.round(v * 100)}%`}
                          darkBackdrop={darkBackdrop}
                          onChange={(secondaryWidth) => updateBlade({ secondaryWidth })}
                        />
                      )}
                    </div>
                  );
                })()}
            </div>
          )}
        </section>

        {/* 2. Edge Wear & Surface Detail */}
        <section>
          <button
            type="button"
            aria-expanded={openSections.surface}
            onClick={() => toggleSection('surface')}
            className={sectionHeaderClass}
          >
            <span>Edge Wear &amp; Surface Detail</span>
            {openSections.surface ? (
              <ChevronDown className="w-4 h-4 opacity-70" aria-hidden="true" />
            ) : (
              <ChevronRight className="w-4 h-4 opacity-70" aria-hidden="true" />
            )}
          </button>

          {openSections.surface && (
            <div className="px-4 pb-4 pt-1 space-y-3.5">
              {!isBaseState && (
                <InheritanceBanner
                  inherited={resolved.inheritance.surfaceInherited}
                  label="Surface finish"
                  darkBackdrop={darkBackdrop}
                  onToggleOverride={() => toggleOverride('surfaceOverride')}
                />
              )}

              <SliderRow
                id="chip-density"
                label="Chip / Notch Density"
                value={resolved.surface.chipDensity}
                min={0}
                max={1}
                step={0.02}
                formatValue={(v) => `${Math.round(v * 100)}%`}
                disabled={!isBaseState && resolved.inheritance.surfaceInherited}
                darkBackdrop={darkBackdrop}
                onChange={(chipDensity) => updateSurface({ chipDensity })}
              />
              <SliderRow
                id="chip-depth"
                label="Chip Depth"
                value={resolved.surface.chipDepth}
                min={0}
                max={1}
                step={0.02}
                formatValue={(v) => `${Math.round(v * 100)}%`}
                disabled={!isBaseState && resolved.inheritance.surfaceInherited}
                darkBackdrop={darkBackdrop}
                onChange={(chipDepth) => updateSurface({ chipDepth })}
              />
              <SliderRow
                id="battle-scratches"
                label="Battle Scratches"
                value={resolved.surface.battleScratches}
                min={0}
                max={1}
                step={0.02}
                formatValue={(v) => `${Math.round(v * 100)}%`}
                disabled={!isBaseState && resolved.inheritance.surfaceInherited}
                darkBackdrop={darkBackdrop}
                onChange={(battleScratches) => updateSurface({ battleScratches })}
              />

              <div className="space-y-1.5">
                <span className={`block text-xs font-medium ${darkBackdrop ? 'text-zinc-300' : 'text-zinc-700'}`}>
                  Blade Surface Pattern
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      ['clean', 'Clean'],
                      ['two_tone', 'Two-Tone'],
                      ['damascus', 'Damascus'],
                      ['segmented', 'Segmented'],
                      ['runes', 'Runes'],
                      ['cracked', 'Cracked'],
                      ['striped', 'Striped'],
                    ] as Array<[BladePattern, string]>
                  ).map(([pat, label]) => (
                    <button
                      key={pat}
                      type="button"
                      disabled={!isBaseState && resolved.inheritance.surfaceInherited}
                      onClick={() => updateSurface({ bladePattern: pat })}
                      className={`${segButtonClass(resolved.surface.bladePattern === pat)} px-1.5 text-[11px] disabled:opacity-50`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className={`block text-xs font-medium ${darkBackdrop ? 'text-zinc-300' : 'text-zinc-700'}`}>
                  Hamon Line Pattern
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      ['straight', 'Straight'],
                      ['wavy', 'Wavy'],
                      ['flame', 'Flame'],
                      ['sawtooth', 'Sawtooth'],
                      ['none', 'None'],
                    ] as Array<[HamonPattern, string]>
                  ).map(([pat, label]) => (
                    <button
                      key={pat}
                      type="button"
                      disabled={!isBaseState && resolved.inheritance.surfaceInherited}
                      onClick={() => updateSurface({ hamonPattern: pat })}
                      className={`${segButtonClass(resolved.surface.hamonPattern === pat)} px-1.5 text-[11px] disabled:opacity-50`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* 3. Guard (Tsuba) & Hilt (Tsuka) */}
        <section>
          <button
            type="button"
            aria-expanded={openSections.guardHilt}
            onClick={() => toggleSection('guardHilt')}
            className={sectionHeaderClass}
          >
            <span>Guard (Tsuba) &amp; Hilt (Tsuka)</span>
            {openSections.guardHilt ? (
              <ChevronDown className="w-4 h-4 opacity-70" aria-hidden="true" />
            ) : (
              <ChevronRight className="w-4 h-4 opacity-70" aria-hidden="true" />
            )}
          </button>

          {openSections.guardHilt && (
            <div className="px-4 pb-4 pt-1 space-y-4">
              {/* Guard Block */}
              <div className="space-y-3">
                {!isBaseState && (
                  <InheritanceBanner
                    inherited={resolved.inheritance.guardInherited}
                    label="Guard"
                    darkBackdrop={darkBackdrop}
                    onToggleOverride={() => toggleOverride('guardOverride')}
                  />
                )}

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`block text-xs font-medium ${darkBackdrop ? 'text-zinc-300' : 'text-zinc-700'}`}>
                      Guard / Collar Shape
                    </span>
                    {resolveEffectiveHiltStyle(resolved) === 'polearm_staff' && (
                      <span className="text-[10px] text-sky-400">Blade socket collar</span>
                    )}
                    {resolveEffectiveHiltStyle(resolved) === 'combat_rod' && (
                      <span className="text-[10px] text-zinc-500">Omitted on rod</span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        ['none', 'None'],
                        ['round', 'Round'],
                        ['octagonal', 'Octagonal'],
                        ['cross', 'Cross'],
                        ['spiked', 'Spiked'],
                        ['crescent', 'Crescent'],
                        ['diamond', 'Diamond'],
                        ['petal', 'Petal'],
                        ['winged', 'Winged'],
                        ['swirl', 'Swirl'],
                      ] as Array<[GuardShape, string]>
                    ).map(([shape, label]) => (
                      <button
                        key={shape}
                        type="button"
                        disabled={!isBaseState && resolved.inheritance.guardInherited}
                        onClick={() => updateGuard({ shape })}
                        className={`${segButtonClass(resolved.guard.shape === shape)} px-1.5 text-[11px] disabled:opacity-50`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {resolved.guard.shape !== 'none' && (
                  <>
                    <SliderRow
                      id="guard-scale"
                      label="Guard Scale"
                      value={resolved.guard.scale}
                      min={0.55}
                      max={2.1}
                      step={0.05}
                      formatValue={(v) => `${v.toFixed(2)}×`}
                      disabled={!isBaseState && resolved.inheritance.guardInherited}
                      darkBackdrop={darkBackdrop}
                      onChange={(scale) => updateGuard({ scale })}
                    />
                    <SliderRow
                      id="guard-thickness"
                      label="Guard Thickness"
                      value={resolved.guard.thickness}
                      min={0.005}
                      max={0.028}
                      step={0.001}
                      formatValue={(v) => `${Math.round(v * 1000)}mm`}
                      disabled={!isBaseState && resolved.inheritance.guardInherited}
                      darkBackdrop={darkBackdrop}
                      onChange={(thickness) => updateGuard({ thickness })}
                    />
                  </>
                )}
              </div>

              <hr className={darkBackdrop ? 'border-zinc-800' : 'border-zinc-200'} />

              {/* Hilt Block */}
              <div className="space-y-3">
                {!isBaseState && (
                  <InheritanceBanner
                    inherited={resolved.inheritance.hiltInherited}
                    label="Hilt & Pommel"
                    darkBackdrop={darkBackdrop}
                    onToggleOverride={() => toggleOverride('hiltOverride')}
                  />
                )}

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`block text-xs font-medium ${darkBackdrop ? 'text-zinc-300' : 'text-zinc-700'}`}>
                      Handle / Shaft Style
                    </span>
                    <span className="text-[10px] font-mono text-zinc-400">
                      {resolveEffectiveHiltStyle(resolved).replace('_', ' ')}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        ['auto', 'Auto Fit'],
                        ['katana_tsuka', 'Sword Hilt'],
                        ['polearm_staff', 'Polearm'],
                        ['combat_rod', 'Combat Rod'],
                        ['twin_staff', 'Twin Staff'],
                      ] as Array<[HiltStyle, string]>
                    ).map(([styleId, label]) => (
                      <button
                        key={styleId}
                        type="button"
                        disabled={!isBaseState && resolved.inheritance.hiltInherited}
                        onClick={() => updateHilt({ hiltStyle: styleId })}
                        className={`${segButtonClass((resolved.hilt.hiltStyle ?? 'auto') === styleId)} px-1.5 text-[11px] disabled:opacity-50`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <SliderRow
                  id="hilt-length"
                  label="Grip / Handle Length"
                  value={resolved.hilt.length}
                  min={0.2}
                  max={1.15}
                  step={0.01}
                  unit="m"
                  disabled={!isBaseState && resolved.inheritance.hiltInherited}
                  darkBackdrop={darkBackdrop}
                  onChange={(length) => updateHilt({ length })}
                />
                <SliderRow
                  id="hilt-curve"
                  label="Hilt Curve"
                  value={resolved.hilt.curve}
                  min={-0.04}
                  max={0.07}
                  step={0.002}
                  formatValue={(v) => `${Math.round(v * 1000)}mm`}
                  disabled={!isBaseState && resolved.inheritance.hiltInherited}
                  darkBackdrop={darkBackdrop}
                  onChange={(curve) => updateHilt({ curve })}
                />

                <div className="space-y-1.5">
                  <span className={`block text-xs font-medium ${darkBackdrop ? 'text-zinc-300' : 'text-zinc-700'}`}>
                    Wrap Pattern
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        ['diamond', 'Diamond Ito'],
                        ['leather', 'Leather'],
                        ['bandages', 'Bandages'],
                        ['spiral_rib', 'Spiral Rib'],
                        ['hex_scales', 'Hex Scales'],
                        ['cord_rings', 'Cord Rings'],
                        ['chain_wrap', 'Chain Wrap'],
                      ] as Array<[WrapPattern, string]>
                    ).map(([pat, label]) => (
                      <button
                        key={pat}
                        type="button"
                        disabled={!isBaseState && resolved.inheritance.hiltInherited}
                        onClick={() => updateHilt({ wrapPattern: pat })}
                        className={`${segButtonClass(resolved.hilt.wrapPattern === pat)} px-1.5 text-[11px] disabled:opacity-50`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className={`block text-xs font-medium ${darkBackdrop ? 'text-zinc-300' : 'text-zinc-700'}`}>
                    Pommel Attachment
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        ['none', 'None'],
                        ['ring', 'Ring'],
                        ['chain', 'Chain'],
                        ['tassel', 'Tassel'],
                        ['ofuda_chain', 'Ofuda Chain'],
                        ['double_tassel', 'Twin Tassel'],
                        ['pommel_spike', 'Butt Spike'],
                        ['crescent_tail', 'Crescent'],
                        ['weighted_orb', 'Spirit Orb'],
                      ] as Array<[PommelAttachment, string]>
                    ).map(([att, label]) => (
                      <button
                        key={att}
                        type="button"
                        disabled={!isBaseState && resolved.inheritance.hiltInherited}
                        onClick={() => updateHilt({ pommelAttachment: att })}
                        className={`${segButtonClass(resolved.hilt.pommelAttachment === att)} px-1.5 text-[11px] disabled:opacity-50`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* 4. Colors & Materials */}
        <section>
          <button
            type="button"
            aria-expanded={openSections.colors}
            onClick={() => toggleSection('colors')}
            className={sectionHeaderClass}
          >
            <span>Colors &amp; Materials</span>
            {openSections.colors ? (
              <ChevronDown className="w-4 h-4 opacity-70" aria-hidden="true" />
            ) : (
              <ChevronRight className="w-4 h-4 opacity-70" aria-hidden="true" />
            )}
          </button>

          {openSections.colors && (
            <div className="px-4 pb-4 pt-1 space-y-3">
              {!isBaseState && (
                <InheritanceBanner
                  inherited={resolved.inheritance.colorsInherited}
                  label="Color palette"
                  darkBackdrop={darkBackdrop}
                  onToggleOverride={() => toggleOverride('colorOverride')}
                />
              )}

              <ColorRow
                id="color-blade-steel"
                label="Blade Steel"
                value={resolved.colors.bladeSteel}
                disabled={!isBaseState && resolved.inheritance.colorsInherited}
                darkBackdrop={darkBackdrop}
                onChange={(bladeSteel) => updateColors({ bladeSteel })}
              />
              <ColorRow
                id="color-edge-glow"
                label="Edge Glow / Energy"
                value={resolved.colors.edgeGlow}
                disabled={!isBaseState && resolved.inheritance.colorsInherited}
                darkBackdrop={darkBackdrop}
                onChange={(edgeGlow) => updateColors({ edgeGlow })}
              />
              <ColorRow
                id="color-guard-metal"
                label="Guard Metal"
                value={resolved.colors.guardMetal}
                disabled={!isBaseState && resolved.inheritance.colorsInherited}
                darkBackdrop={darkBackdrop}
                onChange={(guardMetal) => updateColors({ guardMetal })}
              />
              <ColorRow
                id="color-hilt-wrap"
                label="Hilt Wrap (Ito)"
                value={resolved.colors.hiltWrap}
                disabled={!isBaseState && resolved.inheritance.colorsInherited}
                darkBackdrop={darkBackdrop}
                onChange={(hiltWrap) => updateColors({ hiltWrap })}
              />
              <ColorRow
                id="color-samegawa"
                label="Under-Wrap (Samegawa)"
                value={resolved.colors.samegawa}
                disabled={!isBaseState && resolved.inheritance.colorsInherited}
                darkBackdrop={darkBackdrop}
                onChange={(samegawa) => updateColors({ samegawa })}
              />
            </div>
          )}
        </section>

        {/* 5. Shikai / Bankai Modifiers */}
        <section>
          <button
            type="button"
            aria-expanded={openSections.modifiers}
            onClick={() => toggleSection('modifiers')}
            className={sectionHeaderClass}
          >
            <span>Shikai / Bankai Modifiers</span>
            {openSections.modifiers ? (
              <ChevronDown className="w-4 h-4 opacity-70" aria-hidden="true" />
            ) : (
              <ChevronRight className="w-4 h-4 opacity-70" aria-hidden="true" />
            )}
          </button>

          {openSections.modifiers && (
            <div className="px-4 pb-5 pt-1 space-y-3.5">
              {isBaseState ? (
                <div
                  className={`p-3 rounded border space-y-2.5 text-xs ${
                    darkBackdrop
                      ? 'bg-[#0c0e13] border-zinc-800 text-zinc-400'
                      : 'bg-zinc-100 border-zinc-200 text-zinc-600'
                  }`}
                >
                  <p>
                    Switch to Shikai or Bankai to unlock orbiting rings, energy edge aura, blade cloth wraps, chain attachments, and extreme scale multipliers while keeping your Sealed hilt and palette.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectState('shikai')}
                      className="flex-1 py-1.5 px-2.5 rounded text-xs font-semibold bg-sky-600 text-white hover:bg-sky-500 transition-colors cursor-pointer"
                    >
                      Open Shikai
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectState('bankai')}
                      className="flex-1 py-1.5 px-2.5 rounded text-xs font-semibold bg-red-600 text-white hover:bg-red-500 transition-colors cursor-pointer"
                    >
                      Open Bankai
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <SliderRow
                    id="mod-scale"
                    label="Scale Multiplier"
                    value={currentModifiers.scaleMultiplier}
                    min={0.8}
                    max={1.85}
                    step={0.05}
                    formatValue={(v) => `${v.toFixed(2)}×`}
                    darkBackdrop={darkBackdrop}
                    onChange={(scaleMultiplier) => updateModifiers({ scaleMultiplier })}
                  />

                  <SliderRow
                    id="mod-rings"
                    label="Floating Orbiting Rings"
                    value={currentModifiers.floatingRings}
                    min={0}
                    max={6}
                    step={1}
                    formatValue={(v) => `${Math.round(v)}`}
                    darkBackdrop={darkBackdrop}
                    onChange={(floatingRings) => updateModifiers({ floatingRings })}
                  />

                  {currentModifiers.floatingRings > 0 && (
                    <SliderRow
                      id="mod-ring-radius"
                      label="Orbit Ring Radius"
                      value={currentModifiers.ringRadius}
                      min={0.14}
                      max={0.52}
                      step={0.02}
                      unit="m"
                      darkBackdrop={darkBackdrop}
                      onChange={(ringRadius) => updateModifiers({ ringRadius })}
                    />
                  )}

                  {/* Toggle Rows */}
                  <div className="space-y-2 pt-1">
                    <label className="flex items-center justify-between gap-2 text-xs cursor-pointer">
                      <span className={darkBackdrop ? 'text-zinc-200 font-medium' : 'text-zinc-800 font-medium'}>
                        Dual-Wield Pair
                      </span>
                      <input
                        type="checkbox"
                        checked={currentModifiers.dualWield}
                        onChange={(e) => updateModifiers({ dualWield: e.target.checked })}
                        className="w-4 h-4 accent-red-600 cursor-pointer"
                      />
                    </label>

                    <label className="flex items-center justify-between gap-2 text-xs cursor-pointer pt-1">
                      <span className={darkBackdrop ? 'text-zinc-200 font-medium' : 'text-zinc-800 font-medium'}>
                        Energy Aura Edge
                      </span>
                      <input
                        type="checkbox"
                        checked={currentModifiers.energyAuraEdge}
                        onChange={(e) => updateModifiers({ energyAuraEdge: e.target.checked })}
                        className="w-4 h-4 accent-red-600 cursor-pointer"
                      />
                    </label>

                    {currentModifiers.energyAuraEdge && (
                      <SliderRow
                        id="mod-aura-intensity"
                        label="Aura Intensity"
                        value={currentModifiers.auraIntensity}
                        min={0.3}
                        max={1.6}
                        step={0.05}
                        formatValue={(v) => `${Math.round(v * 100)}%`}
                        darkBackdrop={darkBackdrop}
                        onChange={(auraIntensity) => updateModifiers({ auraIntensity })}
                      />
                    )}

                    <label className="flex items-center justify-between gap-2 text-xs cursor-pointer pt-1">
                      <span className={darkBackdrop ? 'text-zinc-200 font-medium' : 'text-zinc-800 font-medium'}>
                        Cloth / Bandage Wraps on Blade
                      </span>
                      <input
                        type="checkbox"
                        checked={currentModifiers.bladeBandages}
                        onChange={(e) => updateModifiers({ bladeBandages: e.target.checked })}
                        className="w-4 h-4 accent-red-600 cursor-pointer"
                      />
                    </label>

                    <label className="flex items-center justify-between gap-2 text-xs cursor-pointer pt-1">
                      <span className={darkBackdrop ? 'text-zinc-200 font-medium' : 'text-zinc-800 font-medium'}>
                        Chain Attachments
                      </span>
                      <input
                        type="checkbox"
                        checked={currentModifiers.chainAttachments}
                        onChange={(e) => updateModifiers({ chainAttachments: e.target.checked })}
                        className="w-4 h-4 accent-red-600 cursor-pointer"
                      />
                    </label>

                    {currentModifiers.chainAttachments && (
                      <SliderRow
                        id="mod-chain-len"
                        label="Chain Length"
                        value={currentModifiers.chainLength}
                        min={0.25}
                        max={1.15}
                        step={0.05}
                        unit="m"
                        darkBackdrop={darkBackdrop}
                        onChange={(chainLength) => updateModifiers({ chainLength })}
                      />
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </section>
      </div>
    </aside>
  );
};
