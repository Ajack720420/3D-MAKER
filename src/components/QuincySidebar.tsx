import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Dices, Lock, RotateCcw, Sparkles, Unlock } from 'lucide-react';
import { QUINCY_ORDER_THEMES } from '../quincy/randomizeQuincy';
import {
  QUINCY_ARCHETYPE_PRESETS,
  QuincyArrowStyle,
  QuincyBowArchetype,
  QuincyBowGeometryParams,
  QuincyColors,
  QuincyConfig,
  QuincyCrossStyle,
  QuincyFormState,
  QuincyGripStyle,
  QuincyLimbStyle,
  QuincyMaterialMode,
  QuincyRiserParams,
  QuincySurfacePattern,
  QuincyTipFinial,
  QuincyVollstandigModifiers,
  QuincyWingStyle,
  ResolvedQuincyParams,
} from '../quincy/quincyTypes';

type QuincySectionId = 'silhouette' | 'colors' | 'craft' | 'proportions' | 'vollstandig';

interface QuincySidebarProps {
  config: QuincyConfig;
  resolved: ResolvedQuincyParams;
  darkBackdrop: boolean;
  onChangeConfig: (updater: (prev: QuincyConfig) => QuincyConfig) => void;
  onSelectForm: (form: QuincyFormState) => void;
  onLoadTemplate: (templateKey: string) => void;
  onRandomize: () => void;
  onEvolveVollstandig: () => void;
}

const SliderRow: React.FC<{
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
}> = ({ id, label, value, min, max, step, unit = '', formatValue, disabled, darkBackdrop, onChange }) => {
  const display = formatValue ? formatValue(value) : `${value.toFixed(step < 0.01 ? 3 : 2)}${unit}`;
  return (
    <div className={`space-y-1.5 ${disabled ? 'opacity-50' : ''}`}>
      <div className="flex items-center justify-between gap-2 text-xs">
        <label htmlFor={id} className={darkBackdrop ? 'text-zinc-300 font-medium' : 'text-zinc-700 font-medium'}>
          {label}
        </label>
        <span className={`font-mono text-[11px] tabular-nums ${darkBackdrop ? 'text-zinc-400' : 'text-zinc-600'}`}>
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

const ColorRow: React.FC<{
  id: string;
  label: string;
  value: string;
  disabled?: boolean;
  darkBackdrop: boolean;
  onChange: (hex: string) => void;
}> = ({ id, label, value, disabled, darkBackdrop, onChange }) => (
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

const InheritanceBanner: React.FC<{
  inherited: boolean;
  label: string;
  darkBackdrop: boolean;
  onToggleOverride: () => void;
}> = ({ inherited, label, darkBackdrop, onToggleOverride }) => (
  <div
    className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded border text-xs ${
      darkBackdrop
        ? 'bg-[#0c0e13] border-zinc-800 text-zinc-300'
        : 'bg-zinc-100 border-zinc-200 text-zinc-700'
    }`}
  >
    <div className="flex items-center gap-1.5 min-w-0">
      {inherited ? (
        <Lock className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
      ) : (
        <Unlock className="w-3.5 h-3.5 text-cyan-300 shrink-0" aria-hidden="true" />
      )}
      <span className="truncate">
        {inherited ? `${label} inherited from Spirit Bow` : `Custom ${label.toLowerCase()} override active`}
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
          : 'bg-sky-600 text-white hover:bg-sky-500'
      }`}
    >
      {inherited ? 'Override' : 'Relock'}
    </button>
  </div>
);

const QUINCY_TEMPLATES: Array<{ id: string; label: string }> = [
  { id: 'uryu_kojaku', label: 'Uryu Kojaku' },
  { id: 'ginrei_kojaku', label: 'Ginrei Web' },
  { id: 'sternritter_imperial', label: 'Wandenreich' },
  { id: 'sternritter_crossbow', label: 'Crossbow' },
  { id: 'seraph_greatbow', label: 'Seraph Bow' },
  { id: 'seele_hunter', label: 'Seele Bow' },
];

const MATERIAL_MODES: Array<{ id: QuincyMaterialMode; label: string; desc: string }> = [
  { id: 'pure_reishi', label: 'Pure Reishi', desc: 'Translucent spiritual energy (Uryu / Letzt Stil)' },
  { id: 'hybrid', label: 'Hybrid', desc: 'Forged Sternritter riser + pure Reishi energy limbs' },
  { id: 'physical', label: 'Physical', desc: 'Solid Wandenreich steel & imperial gold warbow' },
];

const LIMB_STYLES: Array<{ id: QuincyLimbStyle; label: string }> = [
  { id: 'sleek', label: 'Sleek' },
  { id: 'winged', label: 'Winged' },
  { id: 'gothic', label: 'Gothic' },
  { id: 'lattice', label: 'Lattice' },
];

const TIP_FINIALS: Array<{ id: QuincyTipFinial; label: string }> = [
  { id: 'razor', label: 'Razor' },
  { id: 'barbed', label: 'Barbed' },
  { id: 'forked', label: 'Forked' },
  { id: 'star_crest', label: 'Star Crest' },
];

const ARROW_STYLES: Array<{ id: QuincyArrowStyle; label: string }> = [
  { id: 'none', label: 'No Arrow' },
  { id: 'heilig_pfeil', label: 'Heilig Pfeil' },
  { id: 'broadhead', label: 'Broadhead' },
  { id: 'licht_regen', label: 'Licht Regen (5x)' },
  { id: 'seele_schneider', label: 'Seele Schneider' },
  { id: 'lance', label: 'Spirit Lance' },
];

const CROSS_STYLES: Array<{ id: QuincyCrossStyle; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'classic_cross', label: 'Quincy Cross' },
  { id: 'pentacle', label: 'Ginrei Star' },
  { id: 'sternritter_hex', label: 'Wandenreich' },
  { id: 'maltese', label: 'Maltese' },
  { id: 'sunburst', label: 'Sunburst' },
];

const GRIP_STYLES: Array<{ id: QuincyGripStyle; label: string }> = [
  { id: 'gauntlet', label: 'Sanrei Grip' },
  { id: 'wrapped', label: 'Wrapped Grip' },
  { id: 'crystal_core', label: 'Crystal Core' },
  { id: 'armored_riser', label: 'Armored Riser' },
];

const SURFACE_PATTERNS: Array<{ id: QuincySurfacePattern; label: string }> = [
  { id: 'smooth', label: 'Smooth' },
  { id: 'filigree', label: 'Filigree' },
  { id: 'runic_seal', label: 'Runic Seal' },
  { id: 'cracked_reishi', label: 'Reishi Veins' },
  { id: 'fluted_steel', label: 'Fluted' },
];

const WING_STYLES: Array<{ id: QuincyWingStyle; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'reishi_feathers', label: 'Reishi Feathers' },
  { id: 'energy_blades', label: 'Energy Blades' },
  { id: 'seraph_ribs', label: 'Seraph Ribs' },
  { id: 'star_web', label: 'Star Web' },
];

export const QuincySidebar: React.FC<QuincySidebarProps> = ({
  config,
  resolved,
  darkBackdrop,
  onChangeConfig,
  onSelectForm,
  onLoadTemplate,
  onRandomize,
  onEvolveVollstandig,
}) => {
  const [openSections, setOpenSections] = useState<Record<QuincySectionId, boolean>>({
    silhouette: true,
    colors: true,
    craft: true,
    proportions: false,
    vollstandig: true,
  });

  const activeForm = config.activeForm;
  const isBase = activeForm === 'base';
  const currentFormCfg = config.forms[activeForm];

  const toggleSection = (id: QuincySectionId) => {
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const updateBow = (patch: Partial<QuincyBowGeometryParams>) => {
    onChangeConfig((prev) => ({
      ...prev,
      forms: {
        ...prev.forms,
        [prev.activeForm]: {
          ...prev.forms[prev.activeForm],
          bow: { ...prev.forms[prev.activeForm].bow, ...patch },
        },
      },
    }));
  };

  const selectArchetype = (archetype: QuincyBowArchetype) => {
    const preset = QUINCY_ARCHETYPE_PRESETS[archetype];
    onChangeConfig((prev) => {
      const f = prev.forms[prev.activeForm];
      return {
        ...prev,
        forms: {
          ...prev.forms,
          [prev.activeForm]: {
            ...f,
            archetype,
            bow: { ...preset.bow },
            arrowStyle: f.arrowStyle === 'none' ? 'none' : preset.suggestedArrow,
          },
        },
      };
    });
  };

  const updateRiser = (patch: Partial<QuincyRiserParams>) => {
    onChangeConfig((prev) => {
      if (prev.activeForm === 'base') {
        return {
          ...prev,
          baseTheme: {
            ...prev.baseTheme,
            riser: { ...prev.baseTheme.riser, ...patch },
          },
        };
      }
      const f = prev.forms[prev.activeForm];
      return {
        ...prev,
        forms: {
          ...prev.forms,
          [prev.activeForm]: {
            ...f,
            riserOverride: {
              enabled: true,
              params: { ...f.riserOverride.params, ...patch },
            },
          },
        },
      };
    });
  };

  const toggleRiserOverride = () => {
    if (isBase) return;
    onChangeConfig((prev) => {
      const f = prev.forms[prev.activeForm];
      const nextEnabled = !f.riserOverride.enabled;
      return {
        ...prev,
        forms: {
          ...prev.forms,
          [prev.activeForm]: {
            ...f,
            riserOverride: {
              enabled: nextEnabled,
              params: nextEnabled ? { ...prev.baseTheme.riser } : f.riserOverride.params,
            },
          },
        },
      };
    });
  };

  const updateColors = (patch: Partial<QuincyColors>) => {
    onChangeConfig((prev) => {
      if (prev.activeForm === 'base') {
        return {
          ...prev,
          baseTheme: {
            ...prev.baseTheme,
            colors: { ...prev.baseTheme.colors, ...patch },
          },
        };
      }
      const f = prev.forms[prev.activeForm];
      return {
        ...prev,
        forms: {
          ...prev.forms,
          [prev.activeForm]: {
            ...f,
            colorOverride: {
              enabled: true,
              colors: { ...f.colorOverride.colors, ...patch },
            },
          },
        },
      };
    });
  };

  const toggleColorOverride = () => {
    if (isBase) return;
    onChangeConfig((prev) => {
      const f = prev.forms[prev.activeForm];
      const nextEnabled = !f.colorOverride.enabled;
      return {
        ...prev,
        forms: {
          ...prev.forms,
          [prev.activeForm]: {
            ...f,
            colorOverride: {
              enabled: nextEnabled,
              colors: nextEnabled ? { ...prev.baseTheme.colors } : f.colorOverride.colors,
            },
          },
        },
      };
    });
  };

  const updateModifiers = (patch: Partial<QuincyVollstandigModifiers>) => {
    onChangeConfig((prev) => ({
      ...prev,
      forms: {
        ...prev.forms,
        [prev.activeForm]: {
          ...prev.forms[prev.activeForm],
          modifiers: { ...prev.forms[prev.activeForm].modifiers, ...patch },
        },
      },
    }));
  };

  const panelBg = darkBackdrop
    ? 'bg-[#12151c] border-zinc-800 text-zinc-100'
    : 'bg-[#f8f9fb] border-zinc-200 text-zinc-900';
  const divider = darkBackdrop ? 'border-zinc-800' : 'border-zinc-200';
  const mutedText = darkBackdrop ? 'text-zinc-400' : 'text-zinc-600';

  const chipBtn = (active: boolean) => {
    if (active) {
      return 'bg-sky-500 text-slate-950 border-sky-400 font-semibold';
    }
    return darkBackdrop
      ? 'bg-[#0c0e13] border-zinc-800 text-zinc-300 hover:border-zinc-600 hover:text-white'
      : 'bg-white border-zinc-300 text-zinc-700 hover:border-zinc-400 hover:text-zinc-950';
  };

  const riserLocked = !isBase && resolved.inheritance.riserInherited;
  const colorLocked = !isBase && resolved.inheritance.colorsInherited;
  const currentArchetypeMeta = QUINCY_ARCHETYPE_PRESETS[currentFormCfg.archetype];

  return (
    <aside
      aria-label="Quincy Spirit Bow customization inspector"
      className={`w-[340px] lg:w-[368px] shrink-0 border-l flex flex-col min-h-0 overflow-hidden transition-colors ${panelBg}`}
    >
      {/* Bow Name, Curated Presets & Coherent Randomizer */}
      <div className={`px-4 py-3 border-b space-y-2.5 ${divider}`}>
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="quincy-name-input" className={`text-xs font-medium ${mutedText}`}>
            Bow Designation
          </label>
          <span className={`text-[11px] font-medium ${mutedText}`}>
            {isBase ? 'Base Spirit Bow' : 'Vollständig Form'}
          </span>
        </div>
        <input
          id="quincy-name-input"
          type="text"
          value={config.name}
          onChange={(e) => onChangeConfig((prev) => ({ ...prev, name: e.target.value }))}
          className={`w-full px-2.5 py-1.5 text-sm font-medium rounded border focus:outline-none focus:ring-1 focus:ring-sky-500 ${
            darkBackdrop
              ? 'bg-[#0b0d12] border-zinc-700 text-zinc-100'
              : 'bg-white border-zinc-300 text-zinc-900'
          }`}
        />

        {/* Balanced 2x3 Quincy Presets + Quick Randomize */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className={`text-[11px] font-medium ${mutedText}`}>Quincy Presets</span>
            <button
              type="button"
              onClick={onRandomize}
              className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded border transition-colors cursor-pointer ${
                darkBackdrop
                  ? 'border-sky-500/40 bg-sky-500/15 text-sky-300 hover:bg-sky-500/25'
                  : 'border-sky-400 bg-sky-50 text-sky-700 hover:bg-sky-100'
              }`}
            >
              <Dices className="w-3 h-3" aria-hidden="true" />
              <span>Randomize Bow</span>
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {QUINCY_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onLoadTemplate(tpl.id)}
                className={`px-2 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap truncate cursor-pointer ${chipBtn(
                  false,
                )}`}
              >
                {tpl.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Scrollable Coherent Design Controls */}
      <div className="flex-1 overflow-y-auto divide-y divide-zinc-800/40">
        {/* SECTION 1: Design & Silhouette (High-impact aesthetic levers first!) */}
        <section>
          <button
            type="button"
            aria-expanded={openSections.silhouette}
            onClick={() => toggleSection('silhouette')}
            className={`w-full flex items-center justify-between px-4 py-3 text-left text-xs font-semibold tracking-wide transition-colors cursor-pointer ${
              darkBackdrop ? 'hover:bg-zinc-900/70 text-zinc-100' : 'hover:bg-zinc-100 text-zinc-900'
            }`}
          >
            <span>Design & Silhouette</span>
            {openSections.silhouette ? (
              <ChevronDown className="w-4 h-4 opacity-70" aria-hidden="true" />
            ) : (
              <ChevronRight className="w-4 h-4 opacity-70" aria-hidden="true" />
            )}
          </button>

          {openSections.silhouette && (
            <div className="px-4 pb-4 space-y-3.5">
              {/* Construction Material: Pure Reishi vs Hybrid vs Physical */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className={`text-[11px] font-medium ${mutedText}`}>Construction Material</span>
                  {riserLocked && (
                    <button
                      type="button"
                      onClick={toggleRiserOverride}
                      className="text-[11px] text-sky-400 hover:underline cursor-pointer"
                    >
                      Unlock in Vollständig
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Bow construction material">
                  {MATERIAL_MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      disabled={riserLocked}
                      aria-pressed={resolved.riser.materialMode === m.id}
                      onClick={() => updateRiser({ materialMode: m.id })}
                      className={`px-2 py-1.5 text-[11px] rounded border transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 ${chipBtn(
                        resolved.riser.materialMode === m.id,
                      )}`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                <p className={`text-[11px] leading-snug ${mutedText}`}>
                  {MATERIAL_MODES.find((m) => m.id === resolved.riser.materialMode)?.desc}
                </p>
              </div>

              {/* 8 Bow Archetypes */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className={`text-[11px] font-medium ${mutedText}`}>Bow Silhouette</span>
                  <button
                    type="button"
                    onClick={() => updateBow({ ...currentArchetypeMeta.bow })}
                    title="Reset bow dimensions to archetype defaults"
                    className={`inline-flex items-center gap-1 text-[11px] font-medium hover:underline cursor-pointer ${mutedText}`}
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Quincy bow archetype">
                  {(Object.keys(QUINCY_ARCHETYPE_PRESETS) as QuincyBowArchetype[]).map((key) => {
                    const meta = QUINCY_ARCHETYPE_PRESETS[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={currentFormCfg.archetype === key}
                        onClick={() => selectArchetype(key)}
                        className={`px-2.5 py-1.5 text-xs rounded border text-left transition-colors whitespace-nowrap truncate cursor-pointer ${chipBtn(
                          currentFormCfg.archetype === key,
                        )}`}
                      >
                        {meta.shortLabel}
                      </button>
                    );
                  })}
                </div>
                <p className={`text-[11px] ${mutedText}`}>{currentArchetypeMeta.inspiration}</p>
              </div>

              {/* Limb Craft Style */}
              <div className="space-y-1.5">
                <span className={`text-[11px] font-medium ${mutedText}`}>Limb Craft Style</span>
                <div className="grid grid-cols-4 gap-1" role="group" aria-label="Limb craft style">
                  {LIMB_STYLES.map((style) => (
                    <button
                      key={style.id}
                      type="button"
                      aria-pressed={(currentFormCfg.bow.limbStyle ?? 'sleek') === style.id}
                      onClick={() => updateBow({ limbStyle: style.id })}
                      className={`px-1.5 py-1.5 text-[11px] rounded border transition-colors whitespace-nowrap cursor-pointer ${chipBtn(
                        (currentFormCfg.bow.limbStyle ?? 'sleek') === style.id,
                      )}`}
                    >
                      {style.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tip Finials */}
              <div className="space-y-1.5">
                <span className={`text-[11px] font-medium ${mutedText}`}>Limb Tip Finials</span>
                <div className="grid grid-cols-4 gap-1" role="group" aria-label="Limb tip finial">
                  {TIP_FINIALS.map((finial) => (
                    <button
                      key={finial.id}
                      type="button"
                      aria-pressed={(currentFormCfg.bow.tipFinial ?? 'razor') === finial.id}
                      onClick={() => updateBow({ tipFinial: finial.id })}
                      className={`px-1.5 py-1.5 text-[11px] rounded border transition-colors whitespace-nowrap cursor-pointer ${chipBtn(
                        (currentFormCfg.bow.tipFinial ?? 'razor') === finial.id,
                      )}`}
                    >
                      {finial.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Rooted Multi-Tier Limbs */}
              <div className="space-y-1.5">
                <span className={`text-[11px] font-medium ${mutedText}`}>Layered Limb Tiers</span>
                <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Layered limb tiers">
                  {([1, 2, 3] as const).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      aria-pressed={currentFormCfg.bow.limbSplits === tier}
                      onClick={() => updateBow({ limbSplits: tier })}
                      className={`px-2 py-1.5 text-xs rounded border transition-colors cursor-pointer ${chipBtn(
                        currentFormCfg.bow.limbSplits === tier,
                      )}`}
                    >
                      {tier === 1 ? 'Single' : tier === 2 ? 'Twin Tier' : 'Triple Tier'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* SECTION 2: Spirit Palette & Order Colors (Easy 1-click harmony!) */}
        <section>
          <button
            type="button"
            aria-expanded={openSections.colors}
            onClick={() => toggleSection('colors')}
            className={`w-full flex items-center justify-between px-4 py-3 text-left text-xs font-semibold tracking-wide transition-colors cursor-pointer ${
              darkBackdrop ? 'hover:bg-zinc-900/70 text-zinc-100' : 'hover:bg-zinc-100 text-zinc-900'
            }`}
          >
            <span>Spirit Palette & Colors</span>
            {openSections.colors ? (
              <ChevronDown className="w-4 h-4 opacity-70" aria-hidden="true" />
            ) : (
              <ChevronRight className="w-4 h-4 opacity-70" aria-hidden="true" />
            )}
          </button>

          {openSections.colors && (
            <div className="px-4 pb-4 space-y-3.5">
              {!isBase && (
                <InheritanceBanner
                  inherited={resolved.inheritance.colorsInherited}
                  label="Palette"
                  darkBackdrop={darkBackdrop}
                  onToggleOverride={toggleColorOverride}
                />
              )}

              <div className={`space-y-1.5 ${colorLocked ? 'opacity-50 pointer-events-none' : ''}`}>
                <span className={`text-[11px] font-medium ${mutedText}`}>Quincy Order Palettes</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {QUINCY_ORDER_THEMES.map((pal) => {
                    const isActive =
                      resolved.colors.reishiGlow.toLowerCase() === pal.colors.reishiGlow.toLowerCase() &&
                      resolved.colors.frameMetal.toLowerCase() === pal.colors.frameMetal.toLowerCase();
                    return (
                      <button
                        key={pal.label}
                        type="button"
                        onClick={() => updateColors(pal.colors)}
                        className={`inline-flex items-center gap-1.5 px-2 py-1.5 text-[11px] rounded border transition-colors truncate cursor-pointer ${chipBtn(
                          isActive,
                        )}`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/40"
                          style={{ backgroundColor: pal.colors.reishiGlow }}
                          aria-hidden="true"
                        />
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/25 -ml-2"
                          style={{ backgroundColor: pal.colors.frameMetal }}
                          aria-hidden="true"
                        />
                        <span className="truncate">{pal.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <ColorRow
                  id="q-color-reishi-glow"
                  label="Reishi Energy Glow"
                  value={resolved.colors.reishiGlow}
                  disabled={colorLocked}
                  darkBackdrop={darkBackdrop}
                  onChange={(hex) => updateColors({ reishiGlow: hex })}
                />
                <ColorRow
                  id="q-color-reishi-core"
                  label="Spirit Core"
                  value={resolved.colors.reishiCore}
                  disabled={colorLocked}
                  darkBackdrop={darkBackdrop}
                  onChange={(hex) => updateColors({ reishiCore: hex })}
                />
                <ColorRow
                  id="q-color-frame-metal"
                  label="Wandenreich Steel"
                  value={resolved.colors.frameMetal}
                  disabled={colorLocked}
                  darkBackdrop={darkBackdrop}
                  onChange={(hex) => updateColors({ frameMetal: hex })}
                />
                <ColorRow
                  id="q-color-accent-metal"
                  label="Cross & Trim Metal"
                  value={resolved.colors.accentMetal}
                  disabled={colorLocked}
                  darkBackdrop={darkBackdrop}
                  onChange={(hex) => updateColors({ accentMetal: hex })}
                />
                <ColorRow
                  id="q-color-grip-wrap"
                  label="Grip Wrap"
                  value={resolved.colors.gripWrap}
                  disabled={colorLocked}
                  darkBackdrop={darkBackdrop}
                  onChange={(hex) => updateColors({ gripWrap: hex })}
                />
              </div>
            </div>
          )}
        </section>

        {/* SECTION 3: Heilig Pfeil, Quincy Cross & Riser */}
        <section>
          <button
            type="button"
            aria-expanded={openSections.craft}
            onClick={() => toggleSection('craft')}
            className={`w-full flex items-center justify-between px-4 py-3 text-left text-xs font-semibold tracking-wide transition-colors cursor-pointer ${
              darkBackdrop ? 'hover:bg-zinc-900/70 text-zinc-100' : 'hover:bg-zinc-100 text-zinc-900'
            }`}
          >
            <span>Heilig Pfeil, Cross & Riser</span>
            {openSections.craft ? (
              <ChevronDown className="w-4 h-4 opacity-70" aria-hidden="true" />
            ) : (
              <ChevronRight className="w-4 h-4 opacity-70" aria-hidden="true" />
            )}
          </button>

          {openSections.craft && (
            <div className="px-4 pb-4 space-y-3.5">
              <div className="space-y-1.5">
                <span className={`text-[11px] font-medium ${mutedText}`}>Nocked Spirit Arrow</span>
                <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Spirit arrow style">
                  {ARROW_STYLES.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      aria-pressed={currentFormCfg.arrowStyle === a.id}
                      onClick={() =>
                        onChangeConfig((prev) => ({
                          ...prev,
                          forms: {
                            ...prev.forms,
                            [prev.activeForm]: { ...prev.forms[prev.activeForm], arrowStyle: a.id },
                          },
                        }))
                      }
                      className={`px-2.5 py-1.5 text-xs rounded border text-left transition-colors whitespace-nowrap truncate cursor-pointer ${chipBtn(
                        currentFormCfg.arrowStyle === a.id,
                      )}`}
                    >
                      {a.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between gap-2 text-xs cursor-pointer">
                <span className={darkBackdrop ? 'text-zinc-300 font-medium' : 'text-zinc-700 font-medium'}>
                  Dual Reishi Bowstrings
                </span>
                <input
                  type="checkbox"
                  checked={resolved.dualBowstrings}
                  onChange={(e) =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      forms: {
                        ...prev.forms,
                        [prev.activeForm]: {
                          ...prev.forms[prev.activeForm],
                          dualBowstrings: e.target.checked,
                          modifiers: {
                            ...prev.forms[prev.activeForm].modifiers,
                            dualBowstrings: e.target.checked,
                          },
                        },
                      },
                    }))
                  }
                  className="w-4 h-4 accent-sky-500 cursor-pointer"
                />
              </label>

              {!isBase && (
                <InheritanceBanner
                  inherited={resolved.inheritance.riserInherited}
                  label="Riser & cross"
                  darkBackdrop={darkBackdrop}
                  onToggleOverride={toggleRiserOverride}
                />
              )}

              <div className={`space-y-3 ${riserLocked ? 'opacity-50 pointer-events-none' : ''}`}>
                <div className="space-y-1.5">
                  <span className={`text-[11px] font-medium ${mutedText}`}>Quincy Cross Emblem</span>
                  <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Quincy cross style">
                    {CROSS_STYLES.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        aria-pressed={resolved.riser.crossStyle === c.id}
                        onClick={() => updateRiser({ crossStyle: c.id })}
                        className={`px-2 py-1.5 text-[11px] rounded border transition-colors whitespace-nowrap truncate cursor-pointer ${chipBtn(
                          resolved.riser.crossStyle === c.id,
                        )}`}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className={`text-[11px] font-medium ${mutedText}`}>Grip / Riser Style</span>
                  <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Bow grip style">
                    {GRIP_STYLES.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        aria-pressed={resolved.riser.gripStyle === g.id}
                        onClick={() => updateRiser({ gripStyle: g.id })}
                        className={`px-2 py-1.5 text-[11px] rounded border transition-colors whitespace-nowrap truncate cursor-pointer ${chipBtn(
                          resolved.riser.gripStyle === g.id,
                        )}`}
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>
                </div>

                {resolved.riser.materialMode !== 'pure_reishi' && (
                  <div className="space-y-1.5">
                    <span className={`text-[11px] font-medium ${mutedText}`}>Armor Engraving Pattern</span>
                    <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Armor surface pattern">
                      {SURFACE_PATTERNS.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          aria-pressed={resolved.riser.surfacePattern === p.id}
                          onClick={() => updateRiser({ surfacePattern: p.id })}
                          className={`px-2 py-1.5 text-[11px] rounded border transition-colors whitespace-nowrap truncate cursor-pointer ${chipBtn(
                            resolved.riser.surfacePattern === p.id,
                          )}`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>

        {/* SECTION 4: Fine-Tune Proportions (Collapsed by default with cohesive aesthetic bounds!) */}
        <section>
          <button
            type="button"
            aria-expanded={openSections.proportions}
            onClick={() => toggleSection('proportions')}
            className={`w-full flex items-center justify-between px-4 py-3 text-left text-xs font-semibold tracking-wide transition-colors cursor-pointer ${
              darkBackdrop ? 'hover:bg-zinc-900/70 text-zinc-100' : 'hover:bg-zinc-100 text-zinc-900'
            }`}
          >
            <span>Fine-Tune Proportions</span>
            {openSections.proportions ? (
              <ChevronDown className="w-4 h-4 opacity-70" aria-hidden="true" />
            ) : (
              <ChevronRight className="w-4 h-4 opacity-70" aria-hidden="true" />
            )}
          </button>

          {openSections.proportions && (
            <div className="px-4 pb-4 space-y-3">
              <SliderRow
                id="quincy-height"
                label={currentFormCfg.archetype === 'crossbow' ? 'Prod Wingspan' : 'Bow Span (Height)'}
                value={currentFormCfg.bow.height}
                min={0.95}
                max={2.2}
                step={0.02}
                unit="m"
                darkBackdrop={darkBackdrop}
                onChange={(v) => updateBow({ height: v })}
              />
              <SliderRow
                id="quincy-limb-width"
                label="Limb Width"
                value={currentFormCfg.bow.limbWidth}
                min={0.045}
                max={0.18}
                step={0.004}
                unit="m"
                darkBackdrop={darkBackdrop}
                onChange={(v) => updateBow({ limbWidth: v })}
              />
              <SliderRow
                id="quincy-limb-thickness"
                label="Limb Thickness"
                value={currentFormCfg.bow.limbThickness}
                min={0.014}
                max={0.044}
                step={0.002}
                unit="m"
                darkBackdrop={darkBackdrop}
                onChange={(v) => updateBow({ limbThickness: v })}
              />
              <SliderRow
                id="quincy-arc-depth"
                label="Arc Sweep Depth"
                value={currentFormCfg.bow.arcDepth}
                min={0.26}
                max={0.66}
                step={0.01}
                unit="m"
                darkBackdrop={darkBackdrop}
                onChange={(v) => updateBow({ arcDepth: v })}
              />
              <SliderRow
                id="quincy-recurve"
                label="Recurve Tip Flare"
                value={currentFormCfg.bow.recurveTip}
                min={-0.2}
                max={0.48}
                step={0.02}
                formatValue={(v) => `${Math.round(v * 100)}%`}
                darkBackdrop={darkBackdrop}
                onChange={(v) => updateBow({ recurveTip: v })}
              />
              <SliderRow
                id="quincy-draw-pull"
                label="Bowstring Draw Pull"
                value={currentFormCfg.bow.drawPull}
                min={0.0}
                max={0.54}
                step={0.01}
                unit="m"
                darkBackdrop={darkBackdrop}
                onChange={(v) => updateBow({ drawPull: v })}
              />
              {currentFormCfg.archetype !== 'crossbow' && (
                <SliderRow
                  id="quincy-asymmetry"
                  label="Upper / Lower Asymmetry"
                  value={currentFormCfg.bow.asymmetry}
                  min={-0.25}
                  max={0.35}
                  step={0.02}
                  formatValue={(v) => `${v >= 0 ? '+' : ''}${Math.round(v * 100)}%`}
                  darkBackdrop={darkBackdrop}
                  onChange={(v) => updateBow({ asymmetry: v })}
                />
              )}
              <SliderRow
                id="quincy-riser-scale"
                label="Riser & Cross Scale"
                value={currentFormCfg.bow.riserScale}
                min={0.75}
                max={1.4}
                step={0.05}
                formatValue={(v) => `${Math.round(v * 100)}%`}
                darkBackdrop={darkBackdrop}
                onChange={(v) => updateBow({ riserScale: v })}
              />
            </div>
          )}
        </section>

        {/* SECTION 5: Vollständig / Letzt Stil Upgraded Modifiers */}
        <section>
          <button
            type="button"
            aria-expanded={openSections.vollstandig}
            onClick={() => toggleSection('vollstandig')}
            className={`w-full flex items-center justify-between px-4 py-3 text-left text-xs font-semibold tracking-wide transition-colors cursor-pointer ${
              darkBackdrop ? 'hover:bg-zinc-900/70 text-zinc-100' : 'hover:bg-zinc-100 text-zinc-900'
            }`}
          >
            <span>Vollständig & Letzt Stil Upgrades</span>
            {openSections.vollstandig ? (
              <ChevronDown className="w-4 h-4 opacity-70" aria-hidden="true" />
            ) : (
              <ChevronRight className="w-4 h-4 opacity-70" aria-hidden="true" />
            )}
          </button>

          {openSections.vollstandig && (
            <div className="px-4 pb-5 space-y-3.5">
              {isBase ? (
                <div
                  className={`p-3 rounded border text-xs space-y-2.5 ${
                    darkBackdrop
                      ? 'bg-[#0b0d12] border-zinc-800 text-zinc-400'
                      : 'bg-zinc-100 border-zinc-200 text-zinc-600'
                  }`}
                >
                  <p className="leading-relaxed">
                    Heiligenschein Halos, Reishi Wings, and orbiting Quincy sigils unlock in{' '}
                    <strong className={darkBackdrop ? 'text-sky-300' : 'text-sky-700'}>Vollständig</strong>{' '}
                    while keeping your Spirit Bow palette and cross motif locked.
                  </p>
                  <button
                    type="button"
                    onClick={() => onSelectForm('vollstandig')}
                    className="w-full px-3 py-1.5 text-xs font-semibold rounded bg-sky-500 text-slate-950 hover:bg-sky-400 transition-colors cursor-pointer"
                  >
                    Switch to Vollständig Form
                  </button>
                </div>
              ) : (
                <div className="space-y-3.5">
                  <button
                    type="button"
                    onClick={onEvolveVollstandig}
                    className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded border transition-colors cursor-pointer ${
                      darkBackdrop
                        ? 'border-sky-500/40 bg-sky-500/15 text-sky-300 hover:bg-sky-500/25'
                        : 'border-sky-400 bg-sky-50 text-sky-700 hover:bg-sky-100'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Auto-Evolve from Base Bow</span>
                  </button>

                  <SliderRow
                    id="q-scale-mult"
                    label="Vollständig Scale"
                    value={currentFormCfg.modifiers.scaleMultiplier}
                    min={0.95}
                    max={1.45}
                    step={0.02}
                    formatValue={(v) => `${Math.round(v * 100)}%`}
                    darkBackdrop={darkBackdrop}
                    onChange={(v) => updateModifiers({ scaleMultiplier: v })}
                  />

                  <label className="flex items-center justify-between gap-2 text-xs cursor-pointer">
                    <span className={darkBackdrop ? 'text-zinc-300 font-medium' : 'text-zinc-700 font-medium'}>
                      Heiligenschein Halo Crown
                    </span>
                    <input
                      type="checkbox"
                      checked={currentFormCfg.modifiers.heiligenscheinHalo}
                      onChange={(e) => updateModifiers({ heiligenscheinHalo: e.target.checked })}
                      className="w-4 h-4 accent-sky-500 cursor-pointer"
                    />
                  </label>

                  {currentFormCfg.modifiers.heiligenscheinHalo && (
                    <SliderRow
                      id="q-halo-size"
                      label="Halo Radius"
                      value={currentFormCfg.modifiers.haloSize}
                      min={0.28}
                      max={0.62}
                      step={0.02}
                      unit="m"
                      darkBackdrop={darkBackdrop}
                      onChange={(v) => updateModifiers({ haloSize: v })}
                    />
                  )}

                  <div className="space-y-1.5">
                    <span className={`text-[11px] font-medium ${mutedText}`}>Vollständig Reishi Wings</span>
                    <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Vollständig wing style">
                      {WING_STYLES.map((w) => (
                        <button
                          key={w.id}
                          type="button"
                          aria-pressed={currentFormCfg.modifiers.wingStyle === w.id}
                          onClick={() => updateModifiers({ wingStyle: w.id })}
                          className={`px-2 py-1.5 text-[11px] rounded border text-left transition-colors whitespace-nowrap truncate cursor-pointer ${chipBtn(
                            currentFormCfg.modifiers.wingStyle === w.id,
                          )}`}
                        >
                          {w.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {currentFormCfg.modifiers.wingStyle !== 'none' && (
                    <SliderRow
                      id="q-wing-span"
                      label="Wing Span"
                      value={currentFormCfg.modifiers.wingSpan}
                      min={0.65}
                      max={1.45}
                      step={0.05}
                      unit="m"
                      darkBackdrop={darkBackdrop}
                      onChange={(v) => updateModifiers({ wingSpan: v })}
                    />
                  )}

                  <SliderRow
                    id="q-floating-sigils"
                    label="Orbiting Quincy Sigils"
                    value={currentFormCfg.modifiers.floatingSigils}
                    min={0}
                    max={6}
                    step={1}
                    formatValue={(v) => `${v}`}
                    darkBackdrop={darkBackdrop}
                    onChange={(v) => updateModifiers({ floatingSigils: Math.round(v) })}
                  />

                  <label className="flex items-center justify-between gap-2 text-xs cursor-pointer">
                    <span className={darkBackdrop ? 'text-zinc-300 font-medium' : 'text-zinc-700 font-medium'}>
                      Reishi Surge Aura
                    </span>
                    <input
                      type="checkbox"
                      checked={currentFormCfg.modifiers.reishiAura}
                      onChange={(e) => updateModifiers({ reishiAura: e.target.checked })}
                      className="w-4 h-4 accent-sky-500 cursor-pointer"
                    />
                  </label>

                  <SliderRow
                    id="q-aura-intensity"
                    label="Reishi Luminance"
                    value={currentFormCfg.modifiers.auraIntensity}
                    min={0.5}
                    max={1.5}
                    step={0.05}
                    formatValue={(v) => `${Math.round(v * 100)}%`}
                    darkBackdrop={darkBackdrop}
                    onChange={(v) => updateModifiers({ auraIntensity: v })}
                  />
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </aside>
  );
};
