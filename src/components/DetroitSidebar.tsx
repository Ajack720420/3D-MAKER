import React from 'react';
import { Film, Layers, LockOpen, Pause, Play, RotateCcw, RotateCw, Sliders } from 'lucide-react';
import {
  CounterSectionVariant,
  DETROIT_KITS,
  DetroitAssetId,
  DetroitAssetMetrics,
  DetroitStudioOptions,
  DisplayCaseState,
  DisplayInsertType,
  getAssetById,
  getAssetsByKit,
  getKitById,
  KitId,
} from '../detroit/detroitTypes';

interface DetroitSidebarProps {
  options: DetroitStudioOptions;
  metrics: DetroitAssetMetrics | null;
  darkBackdrop: boolean;
  activeClipName: string | null;
  isClipPlaying: boolean;
  onChangeOptions: (updater: (prev: DetroitStudioOptions) => DetroitStudioOptions) => void;
  onSelectKit: (kitId: KitId) => void;
  onSelectAsset: (assetId: DetroitAssetId) => void;
  onSelectClip: (clipName: string | null) => void;
  onTogglePlayClip: () => void;
  onResetClip: () => void;
}

export const DetroitSidebar: React.FC<DetroitSidebarProps> = ({
  options,
  metrics,
  darkBackdrop,
  activeClipName,
  isClipPlaying,
  onChangeOptions,
  onSelectKit,
  onSelectAsset,
  onSelectClip,
  onTogglePlayClip,
  onResetClip,
}) => {
  const activeKit = getKitById(options.selectedKit);
  const kitAssets = getAssetsByKit(options.selectedKit);
  const activeDef = getAssetById(options.selectedAsset);

  const panelBg = darkBackdrop
    ? 'bg-[#12151c] border-zinc-800 text-zinc-100'
    : 'bg-[#f8f9fb] border-zinc-200 text-zinc-900';

  const sectionBorder = darkBackdrop ? 'border-zinc-800/90' : 'border-zinc-200';
  const mutedText = darkBackdrop ? 'text-zinc-400' : 'text-zinc-600';
  const cardBg = darkBackdrop ? 'bg-[#0b0d12] border-zinc-800' : 'bg-white border-zinc-300';

  const segBtn = (active: boolean) =>
    active
      ? 'bg-amber-500 text-slate-950 font-semibold'
      : darkBackdrop
        ? 'bg-[#0b0d12] text-zinc-300 border-zinc-800 hover:bg-zinc-800'
        : 'bg-white text-zinc-700 border-zinc-300 hover:bg-zinc-100';

  return (
    <aside
      aria-label="Detroit PBR Asset Inspector"
      className={`w-[340px] shrink-0 h-full border-l flex flex-col overflow-hidden select-none ${panelBg}`}
    >
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
        {/* Kit Selector */}
        <section className={`pb-4 border-b ${sectionBorder}`}>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
              Asset Kit Selection
            </h2>
            <span className={`text-[11px] font-mono ${mutedText}`}>
              {kitAssets.length} items
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Select robbery kit">
            {DETROIT_KITS.map((kit) => {
              const active = kit.id === options.selectedKit;
              return (
                <button
                  key={kit.id}
                  type="button"
                  onClick={() => onSelectKit(kit.id)}
                  aria-pressed={active}
                  className={`px-2 py-1.5 text-left rounded border text-xs transition-colors cursor-pointer ${
                    active
                      ? 'bg-amber-500/15 border-amber-500 text-amber-300 font-semibold'
                      : darkBackdrop
                        ? 'bg-[#0b0d12] border-zinc-800 text-zinc-300 hover:border-zinc-700'
                        : 'bg-white border-zinc-300 text-zinc-700 hover:bg-zinc-100'
                  }`}
                >
                  <div className="font-semibold leading-tight">{kit.numberLabel}</div>
                  <div className={`text-[10px] truncate ${active ? 'text-amber-200/80' : mutedText}`}>
                    {kit.title}
                  </div>
                </button>
              );
            })}
          </div>

          <p className={`mt-2.5 text-xs leading-relaxed ${mutedText}`}>
            {activeKit.description}
          </p>
        </section>

        {/* Asset List within Active Kit */}
        <section className={`pb-4 border-b ${sectionBorder}`}>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
              {activeKit.numberLabel} — {activeKit.title}
            </h2>
          </div>

          <div
            className="space-y-1.5 max-h-[300px] overflow-y-auto pr-1"
            role="listbox"
            aria-label="Select 3D asset in kit"
          >
            {kitAssets.map((asset) => {
              const isSelected = asset.id === options.selectedAsset;
              return (
                <button
                  key={asset.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => onSelectAsset(asset.id)}
                  className={`w-full text-left px-3 py-2 rounded border transition-colors cursor-pointer ${
                    isSelected
                      ? darkBackdrop
                        ? 'bg-amber-500/12 border-amber-500/80 text-zinc-100'
                        : 'bg-amber-50 border-amber-500 text-zinc-950'
                      : darkBackdrop
                        ? 'bg-[#0b0d12] border-zinc-800/80 text-zinc-300 hover:border-zinc-700'
                        : 'bg-white border-zinc-300 text-zinc-800 hover:bg-zinc-50'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-semibold leading-snug">
                      <span className="font-mono text-amber-400 mr-1.5">
                        #{String(asset.itemNumber).padStart(2, '0')}
                      </span>
                      {asset.name}
                    </span>
                    <span className={`text-[10px] font-mono shrink-0 ${mutedText}`}>
                      {asset.nominalMeters[0].toFixed(2)}×{asset.nominalMeters[1].toFixed(2)}m
                    </span>
                  </div>
                  <div className={`mt-0.5 text-[11px] truncate ${mutedText}`}>
                    {asset.locationTags.join(' · ')}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Interactive PBR Asset States & Articulation */}
        <section className={`pb-4 border-b ${sectionBorder} space-y-3.5`}>
          <div className="flex items-center justify-between">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Asset Controls & States</span>
            </h2>
            <button
              type="button"
              onClick={() =>
                onChangeOptions((prev) => ({
                  ...prev,
                  caseState: 'intact',
                  doorOpen: false,
                  switchesActive: true,
                  cameraRotate: true,
                  wearLevel: 0.45,
                  explodeAmount: 0,
                }))
              }
              className={`inline-flex items-center gap-1 text-[11px] ${mutedText} hover:text-amber-400 cursor-pointer`}
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>

          {/* Breakable State Switch (Intact / Open / Smashed) */}
          {activeDef.capabilities.hasBreakableStates && (
            <div className="space-y-1.5">
              <div className={`text-xs font-medium ${mutedText}`}>Damage & Access State</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  activeDef.id === 'kit6_35_broken_storefront_window'
                    ? ([
                        { id: 'smashed', label: 'Smashed' },
                        { id: 'open', label: 'Intact' },
                      ] as Array<{ id: DisplayCaseState; label: string }>)
                    : ([
                        { id: 'intact', label: 'Intact' },
                        { id: 'open', label: 'Open' },
                        { id: 'smashed', label: 'Smashed' },
                      ] as Array<{ id: DisplayCaseState; label: string }>)
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() =>
                      onChangeOptions((prev) => ({
                        ...prev,
                        caseState: st.id,
                        doorOpen: st.id === 'open',
                      }))
                    }
                    className={`px-2 py-1.5 rounded border text-xs transition-colors cursor-pointer ${segBtn(
                      options.caseState === st.id,
                    )}`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Interchangeable Display Inserts (Context-aware: Dispensary vs Pawn & Gun Store vs Insert Catalog) */}
          {activeDef.capabilities.hasDisplayInserts && (() => {
            const isPawnCounter =
              activeDef.id === 'kit1_02_pawn_display_counter' ||
              activeDef.id === 'kit1_04_pawn_case_states';
            const isBlackCounter = activeDef.id === 'kit1_143_black_display_counter';
            const allInserts: Array<{ id: DisplayInsertType; label: string }> = isBlackCounter
              ? [
                  { id: 'luxury', label: 'Bullion & Cash' },
                  { id: 'electronics', label: 'Electronics' },
                  { id: 'jewelry', label: 'Jewelry' },
                  { id: 'pistols', label: 'Pistols' },
                ]
              : isPawnCounter
                ? [
                    { id: 'tactical', label: 'Armor & Grenades' },
                    { id: 'pistols', label: 'Pistols' },
                    { id: 'jewelry', label: 'Jewelry' },
                    { id: 'electronics', label: 'Electronics' },
                  ]
                : activeDef.id === 'kit1_01_dispensary_counter_case'
                  ? [
                      { id: 'cannabis', label: 'Cannabis' },
                      { id: 'pistols', label: 'Pistols' },
                      { id: 'jewelry', label: 'Jewelry' },
                    ]
                  : [
                      { id: 'cannabis', label: 'Cannabis' },
                      { id: 'tactical', label: 'Armor & Grenades' },
                      { id: 'pistols', label: 'Pistols' },
                      { id: 'jewelry', label: 'Jewelry' },
                      { id: 'electronics', label: 'Electronics' },
                      { id: 'luxury', label: 'Bullion & Cash' },
                    ];
            const activeInsert = isBlackCounter && options.insertType === 'cannabis'
              ? 'luxury'
              : isPawnCounter && options.insertType === 'cannabis'
                ? 'tactical'
                : options.insertType;

            return (
              <div className="space-y-1.5">
                <div className={`text-xs font-medium ${mutedText}`}>Display Tray Insert</div>
                <div
                  className={`grid gap-1.5 ${
                    allInserts.length >= 4 || isPawnCounter ? 'grid-cols-2' : 'grid-cols-3'
                  }`}
                >
                  {allInserts.map((ins) => (
                    <button
                      key={ins.id}
                      type="button"
                      onClick={() =>
                        onChangeOptions((prev) => ({ ...prev, insertType: ins.id }))
                      }
                      className={`px-2 py-1.5 rounded border text-xs transition-colors cursor-pointer ${segBtn(
                        activeInsert === ins.id,
                      )}`}
                    >
                      {ins.label}
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Pharmacy Counter Layout (Straight / L-Corner) */}
          {activeDef.capabilities.hasCounterLayout && (
            <div className="space-y-1.5">
              <div className={`text-xs font-medium ${mutedText}`}>Counter Section Variant</div>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'straight', label: 'Straight Section' },
                    { id: 'corner', label: 'Corner L-Section' },
                  ] as Array<{ id: CounterSectionVariant; label: string }>
                ).map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() =>
                      onChangeOptions((prev) => ({ ...prev, counterVariant: v.id }))
                    }
                    className={`px-2 py-1.5 rounded border text-xs transition-colors cursor-pointer ${segBtn(
                      options.counterVariant === v.id,
                    )}`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Hinged Door / Lid / Locking Bar Toggle */}
          {activeDef.capabilities.hasHingeDoor && (
            <button
              type="button"
              onClick={() =>
                onChangeOptions((prev) => ({
                  ...prev,
                  doorOpen: !prev.doorOpen,
                }))
              }
              aria-pressed={options.doorOpen}
              className={`w-full flex items-center justify-between px-3 py-2 rounded border text-xs font-medium transition-colors cursor-pointer ${
                options.doorOpen
                  ? 'bg-amber-500/15 border-amber-500 text-amber-300'
                  : darkBackdrop
                    ? 'bg-[#0b0d12] border-zinc-800 text-zinc-200 hover:border-zinc-700'
                    : 'bg-white border-zinc-300 text-zinc-800 hover:bg-zinc-50'
              }`}
            >
              <span className="flex items-center gap-2">
                <LockOpen className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{activeDef.capabilities.hingeLabel || 'Hinged Access'}</span>
              </span>
              <span className="font-mono text-[11px]">
                {options.doorOpen ? 'OPEN' : 'CLOSED'}
              </span>
            </button>
          )}

          {/* Rotate Camera Toggle */}
          {activeDef.capabilities.hasRotateToggle && (
            <button
              type="button"
              data-testid="camera-rotate-toggle"
              disabled={!options.switchesActive}
              onClick={() =>
                onChangeOptions((prev) => ({
                  ...prev,
                  cameraRotate: !prev.cameraRotate,
                }))
              }
              aria-pressed={options.switchesActive && options.cameraRotate}
              className={`w-full flex items-center justify-between px-3 py-2 rounded border text-xs font-medium transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                !options.switchesActive
                  ? darkBackdrop
                    ? 'bg-[#0b0d12] border-zinc-800 text-zinc-500'
                    : 'bg-zinc-100 border-zinc-300 text-zinc-400'
                  : options.cameraRotate
                    ? 'bg-amber-500/15 border-amber-500 text-amber-300'
                    : darkBackdrop
                      ? 'bg-[#0b0d12] border-zinc-800 text-zinc-200 hover:border-zinc-700'
                      : 'bg-white border-zinc-300 text-zinc-800 hover:bg-zinc-50'
              }`}
            >
              <span className="flex items-center gap-2">
                <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{activeDef.capabilities.rotateLabel || 'Rotate Camera'}</span>
              </span>
              <span className="font-mono text-[11px]">
                {!options.switchesActive
                  ? 'DISABLED'
                  : options.cameraRotate
                    ? 'ROTATING'
                    : 'STATIONARY'}
              </span>
            </button>
          )}

          {/* Active / Tripped or Disabled Hardware Toggle */}
          {activeDef.capabilities.hasSwitchToggle && (
            <button
              type="button"
              data-testid="asset-switch-toggle"
              onClick={() =>
                onChangeOptions((prev) => ({
                  ...prev,
                  switchesActive: !prev.switchesActive,
                }))
              }
              aria-pressed={options.switchesActive}
              className={`w-full flex items-center justify-between px-3 py-2 rounded border text-xs font-medium transition-colors cursor-pointer ${
                options.switchesActive
                  ? 'bg-emerald-500/15 border-emerald-500/70 text-emerald-300'
                  : 'bg-red-500/15 border-red-500/70 text-red-300'
              }`}
            >
              <span>{activeDef.capabilities.switchLabel || 'Hardware State'}</span>
              <span className="font-mono text-[11px]">
                {options.switchesActive
                  ? activeDef.capabilities.switchOnLabel || 'ARMED / ON'
                  : activeDef.capabilities.switchOffLabel || 'TRIPPED / ALERT'}
              </span>
            </button>
          )}

          {/* Reference Context Toggle (Long Guns in Rack / Pistol in Case / Pallet Boxes) */}
          {activeDef.capabilities.hasReferenceContext && (
            <label className="flex items-center justify-between text-xs cursor-pointer py-1">
              <span className={mutedText}>
                {activeDef.capabilities.referenceLabel || 'Show Placement Reference'}
              </span>
              <input
                type="checkbox"
                checked={options.showReferenceContext}
                onChange={(e) =>
                  onChangeOptions((prev) => ({
                    ...prev,
                    showReferenceContext: e.target.checked,
                  }))
                }
                className="accent-amber-500 w-4 h-4 cursor-pointer"
              />
            </label>
          )}

          {/* Detroit Surface Wear Slider */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className={mutedText}>Detroit Surface Wear & Patina</span>
              <span className="font-mono">{Math.round(options.wearLevel * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={options.wearLevel}
              onChange={(e) =>
                onChangeOptions((prev) => ({
                  ...prev,
                  wearLevel: parseFloat(e.target.value),
                }))
              }
              className="w-full accent-amber-500 cursor-pointer"
            />
          </div>

          {/* Exploded Sub-Assembly Slider */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className={mutedText}>Exploded Part Inspection</span>
              <span className="font-mono">{Math.round(options.explodeAmount * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={options.explodeAmount}
              onChange={(e) =>
                onChangeOptions((prev) => ({
                  ...prev,
                  explodeAmount: parseFloat(e.target.value),
                }))
              }
              className="w-full accent-amber-500 cursor-pointer"
            />
          </div>
        </section>

        {/* Unity 6 GLB Animation Clips & Live Playback */}
        <section className={`pb-4 border-b ${sectionBorder} space-y-2.5`} aria-label="Unity 6 Animation Clips">
          <div className="flex items-center justify-between">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <Film className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Unity 6 Animation Clips</span>
            </h2>
            <span className={`text-[10px] font-mono ${mutedText}`}>
              {metrics?.animationClips?.length ?? 0} clips
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              data-testid="anim-play-toggle"
              disabled={!metrics?.animationClips?.length}
              onClick={onTogglePlayClip}
              className={`flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded border text-xs font-medium transition-colors cursor-pointer disabled:opacity-40 ${
                isClipPlaying
                  ? 'bg-amber-500 text-slate-950 border-amber-500 font-semibold'
                  : darkBackdrop
                    ? 'bg-[#0b0d12] border-zinc-800 text-zinc-200 hover:border-amber-500/60'
                    : 'bg-white border-zinc-300 text-zinc-800 hover:bg-zinc-100'
              }`}
            >
              {isClipPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Pause Clip</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{activeClipName ? 'Resume Clip' : 'Play Clip'}</span>
                </>
              )}
            </button>
            <button
              type="button"
              data-testid="anim-reset-pose"
              onClick={onResetClip}
              className={`flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded border text-xs font-medium transition-colors cursor-pointer ${
                darkBackdrop
                  ? 'bg-[#0b0d12] border-zinc-800 text-zinc-300 hover:border-zinc-700'
                  : 'bg-white border-zinc-300 text-zinc-700 hover:bg-zinc-100'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset Pose</span>
            </button>
          </div>

          <div className="space-y-1 max-h-[168px] overflow-y-auto pr-0.5" role="listbox" aria-label="Animation clips">
            {(metrics?.animationClips ?? []).map((clip) => {
              const selected = activeClipName === clip.name;
              return (
                <button
                  key={clip.name}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  data-clip-name={clip.name}
                  onClick={() => onSelectClip(clip.name)}
                  className={`w-full text-left px-2.5 py-1.5 rounded border text-[11px] flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    selected
                      ? 'bg-amber-500/15 border-amber-500 text-amber-300'
                      : darkBackdrop
                        ? 'bg-[#0b0d12] border-zinc-800/80 text-zinc-300 hover:border-zinc-700'
                        : 'bg-white border-zinc-300 text-zinc-800 hover:bg-zinc-50'
                  }`}
                >
                  <span className="font-mono truncate">{clip.name}</span>
                  <span className="flex items-center gap-1.5 shrink-0 font-mono text-[10px]">
                    <span className={mutedText}>{clip.durationSec.toFixed(1)}s</span>
                    <span
                      className={`px-1 py-0.5 border text-[9px] uppercase tracking-wider ${
                        clip.loop
                          ? 'border-emerald-500/60 text-emerald-400 bg-emerald-500/10'
                          : 'border-sky-500/60 text-sky-400 bg-sky-500/10'
                      }`}
                    >
                      {clip.loop ? 'LOOP' : 'ONCE'}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Unity 6 Export Hierarchy Inspector */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Unity 6 Hierarchy Nodes</span>
            </h2>
            <span className={`text-[10px] font-mono ${mutedText}`}>
              {activeDef.unityFileName}.glb
            </span>
          </div>

          <p className={`text-xs leading-relaxed ${mutedText}`}>{activeDef.summary}</p>

          <div className={`rounded border p-2.5 space-y-1.5 ${cardBg}`}>
            {(metrics?.nodes ?? []).map((node) => (
              <div
                key={node.name}
                className="flex items-center justify-between text-[11px] font-mono gap-2"
              >
                <span className="truncate">
                  {node.name}
                  {node.hasPivot && (
                    <span className="text-amber-400 ml-1.5">[Pivot]</span>
                  )}
                </span>
                <span className={`shrink-0 ${mutedText}`}>
                  {node.triangles.toLocaleString()} tris
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </aside>
  );
};
