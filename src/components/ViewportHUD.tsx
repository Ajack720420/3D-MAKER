import React, { useState } from 'react';
import {
  Bike,
  Camera,
  CarFront,
  ChevronDown,
  ChevronUp,
  Compass,
  Download,
  DoorOpen,
  Image as ImageIcon,
  Layers,
  Lightbulb,
  Moon,
  Package,
  Sun,
  Wrench,
  X,
} from 'lucide-react';
import { CAMERA_PRESETS, CameraPreset, DoorId, DOOR_SPECS } from '../car/carDimensions';
import { ATV_PART_SPECS } from '../car/atvSpecs';
import { HARLEY_PART_SPECS } from '../car/harleySpecs';
import { MOTO_PART_SPECS } from '../car/motorcycleSpecs';
import { AssemblyStats, formatBytes } from '../car/exportGlb';
import { DoorStateMap } from '../car/studioScene';
import { ExportPartId, VEHICLE_CATALOG, VehicleCategory, VehicleId } from '../car/vehicleTypes';

export type DockTab = 'camera' | 'parts' | 'export';

interface ViewportHUDProps {
  activeVehicle: VehicleId;
  onSelectVehicle: (id: VehicleId) => void;
  activeTab: DockTab;
  onTabChange: (tab: DockTab) => void;
  dockCollapsed: boolean;
  onToggleDock: () => void;
  activePreset: CameraPreset['id'];
  onSelectPreset: (id: CameraPreset['id']) => void;
  doorStates: DoorStateMap;
  onToggleDoor: (id: DoorId) => void;
  onSetAllDoors: (open: boolean) => void;
  hoodOpen: boolean;
  onToggleHood: () => void;
  bikeSteer: -1 | 0 | 1;
  onSetBikeSteer: (dir: -1 | 0 | 1) => void;
  bikeKickstand: boolean;
  onToggleBikeKickstand: () => void;
  explodeAmount: number;
  onExplodeChange: (val: number) => void;
  lightsOn: boolean;
  onToggleLights: () => void;
  nightMode: boolean;
  onToggleNightMode: () => void;
  showReference: boolean;
  onToggleReference: () => void;
  stats: AssemblyStats | null;
  exportingKey: string | null;
  lastExportMessage: string | null;
  exportError: string | null;
  onExportPartGlb: (partId: 'full' | ExportPartId) => void;
  onExportZip: () => void;
}

const VEHICLE_BUTTONS: Array<{ id: VehicleId; label: string }> = [
  { id: 'challenger', label: 'Challenger' },
  { id: 'charger', label: 'Charger' },
  { id: 'chargerPolice', label: 'Detroit Police' },
  { id: 'durango', label: 'Durango SRT' },
  { id: 'mustang', label: 'Mustang DH' },
  { id: 'mustang06', label: "'06 Mustang" },
  { id: 'cherokee', label: 'Cherokee' },
  { id: 'trackhawk', label: 'Trackhawk' },
  { id: 'wrangler', label: 'Wrangler' },
  { id: 'fusion08', label: "'09 Fusion" },
  { id: 'malibu06', label: "'09 Malibu" },
  { id: 'malibu18', label: "'18 Malibu" },
  { id: 'detroitSwat', label: 'Detroit SWAT' },
  { id: 'brinksTruck', label: "Brink's Truck" },
  { id: 'kurokawaR1000', label: 'Kurokawa R1000' },
  { id: 'harleyCruiser', label: 'Harley-Davidson' },
  { id: 'sportAtv', label: '4-Wheeler ATV' },
];

export const ViewportHUD: React.FC<ViewportHUDProps> = ({
  activeVehicle,
  onSelectVehicle,
  activeTab,
  onTabChange,
  dockCollapsed,
  onToggleDock,
  activePreset,
  onSelectPreset,
  doorStates,
  onToggleDoor,
  onSetAllDoors,
  hoodOpen,
  onToggleHood,
  bikeSteer,
  onSetBikeSteer,
  bikeKickstand,
  onToggleBikeKickstand,
  explodeAmount,
  onExplodeChange,
  lightsOn,
  onToggleLights,
  nightMode,
  onToggleNightMode,
  showReference,
  onToggleReference,
  stats,
  exportingKey,
  lastExportMessage,
  exportError,
  onExportPartGlb,
  onExportZip,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'all' | VehicleCategory>('all');
  const anyDoorOpen = Object.values(doorStates).some(Boolean);
  const allDoorsOpen = Object.values(doorStates).every(Boolean);
  const meta = VEHICLE_CATALOG[activeVehicle];
  const isMoto = meta.category === 'motorcycle';
  const isAtv = meta.category === 'atv';
  const isPowersport = isMoto || isAtv;

  const coreExportParts: Array<{ id: ExportPartId; filename: string }> = [
    {
      id: 'bodyMain',
      filename: isMoto ? 'Bike_Chassis_Main.glb' : isAtv ? 'ATV_Chassis_Main.glb' : 'Car_Body_Main.glb',
    },
    {
      id: 'hood',
      filename: isMoto ? 'FuelTank_Airbox_Cover.glb' : isAtv ? 'ATV_Front_Cargo_Hood.glb' : 'Hood_Engine_Roof.glb',
    },
    { id: 'headlights', filename: 'Headlights_Assembly.glb' },
    { id: 'taillights', filename: 'Taillights_Assembly.glb' },
  ];
  const activeSubParts =
    activeVehicle === 'harleyCruiser'
      ? HARLEY_PART_SPECS
      : isAtv
        ? ATV_PART_SPECS
        : isMoto
          ? MOTO_PART_SPECS
          : DOOR_SPECS;

  const visibleButtons = VEHICLE_BUTTONS.filter(
    (b) => categoryFilter === 'all' || VEHICLE_CATALOG[b.id].category === categoryFilter,
  );

  const handleCategoryClick = (cat: 'all' | VehicleCategory) => {
    setCategoryFilter(cat);
    if (cat === 'motorcycle' && VEHICLE_CATALOG[activeVehicle].category !== 'motorcycle') {
      onSelectVehicle('harleyCruiser');
    } else if (cat === 'atv' && VEHICLE_CATALOG[activeVehicle].category !== 'atv') {
      onSelectVehicle('sportAtv');
    } else if (cat === 'car' && VEHICLE_CATALOG[activeVehicle].category !== 'car') {
      onSelectVehicle('challenger');
    }
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-5 sm:p-6">
      {/* Top Row: Minimal Unboxed Brand Header + Vehicle Category & Fleet Switcher (Left) & Reference Sheet (Right) */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="pointer-events-auto flex flex-col gap-2 select-none">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <h1
                className={`text-xl sm:text-2xl font-semibold tracking-tight leading-none transition-colors ${
                  nightMode ? 'text-zinc-100' : 'text-zinc-900'
                }`}
                style={{ fontFamily: "'Outfit', sans-serif" }}
              >
                {meta.title}
              </h1>
              <p
                className={`mt-1.5 flex flex-wrap items-center gap-2 text-xs font-medium tabular-nums transition-colors ${
                  nightMode ? 'text-zinc-400' : 'text-zinc-600'
                }`}
              >
                <span>{meta.subtitle}</span>
                {stats && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{stats.totalTriangles.toLocaleString()} tris</span>
                  </>
                )}
              </p>
            </div>

            {/* Category Filter: All | Cars & Trucks | Motorcycles | ATVs */}
            <div
              role="group"
              aria-label="Filter vehicle type"
              className={`inline-flex items-center gap-0.5 rounded-lg p-0.5 border transition-colors ${
                nightMode
                  ? 'bg-[#141821] border-white/12'
                  : 'bg-[#d8dce2] border-zinc-400/50'
              }`}
            >
              {(
                [
                  { id: 'all', label: 'All (17)' },
                  { id: 'car', label: 'Cars & Trucks' },
                  { id: 'motorcycle', label: 'Motorcycles' },
                  { id: 'atv', label: 'ATVs' },
                ] as const
              ).map((cat) => {
                const active = categoryFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCategoryClick(cat.id)}
                    aria-pressed={active}
                    data-testid={`category-btn-${cat.id}`}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? nightMode
                          ? 'bg-amber-500 text-zinc-950'
                          : 'bg-zinc-900 text-white'
                        : nightMode
                          ? 'text-zinc-300 hover:text-white'
                          : 'text-zinc-700 hover:text-zinc-950'
                    }`}
                  >
                    {cat.id === 'motorcycle' && <Bike className="h-3 w-3" aria-hidden="true" />}
                    {cat.id === 'car' && <CarFront className="h-3 w-3" aria-hidden="true" />}
                    {cat.id === 'atv' && <Compass className="h-3 w-3" aria-hidden="true" />}
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Clean Multi-Category Fleet Switcher */}
          <div
            role="group"
            aria-label="Select vehicle model"
            className={`inline-flex max-w-[1390px] flex-wrap items-center gap-0.5 rounded-lg p-1 border transition-colors ${
              nightMode
                ? 'bg-[#141821] border-white/12'
                : 'bg-[#d8dce2] border-zinc-400/50'
            }`}
          >
            {visibleButtons.map(({ id: vId, label }) => {
              const selected = activeVehicle === vId;
              const vCat = VEHICLE_CATALOG[vId].category;
              return (
                <button
                  key={vId}
                  type="button"
                  onClick={() => onSelectVehicle(vId)}
                  aria-pressed={selected}
                  data-testid={`vehicle-btn-${vId}`}
                  className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selected
                      ? nightMode
                        ? 'bg-white text-zinc-950'
                        : 'bg-zinc-900 text-white'
                      : vCat === 'motorcycle'
                        ? nightMode
                          ? 'text-sky-300 hover:text-white'
                          : 'text-blue-900 hover:text-zinc-950'
                        : vCat === 'atv'
                          ? nightMode
                            ? 'text-rose-300 hover:text-white'
                            : 'text-red-900 hover:text-zinc-950'
                          : nightMode
                            ? 'text-zinc-300 hover:text-white'
                            : 'text-zinc-700 hover:text-zinc-950'
                  }`}
                >
                  {vCat === 'motorcycle' ? (
                    <Bike className="h-2.5 w-2.5" aria-hidden="true" />
                  ) : vCat === 'atv' ? (
                    <Compass className="h-2.5 w-2.5" aria-hidden="true" />
                  ) : (
                    <CarFront className="h-2.5 w-2.5" aria-hidden="true" />
                  )}
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Top Utility: Reference Photo (Challenger only) */}
        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          {meta.hasReferencePhoto && (
            <button
              type="button"
              onClick={onToggleReference}
              aria-pressed={showReference}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 border cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 ${
                showReference
                  ? 'bg-zinc-900 text-white border-zinc-900'
                  : nightMode
                    ? 'bg-[#151923] text-zinc-100 border-white/15 hover:bg-[#1e2432]'
                    : 'bg-[#e6e8ec] text-zinc-800 border-zinc-300/90 hover:bg-white'
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reference Photo</span>
            </button>
          )}
        </div>
      </header>

      {/* Optional Reference Sheet Comparison Card (Top-Right corner, never blocks car center) */}
      {showReference && meta.hasReferencePhoto && (
        <aside
          aria-label="Reference image comparison"
          className="pointer-events-auto fixed top-16 right-5 sm:right-6 z-20 w-72 sm:w-88 rounded-xl bg-[#16181c] p-2.5 text-zinc-100 shadow-2xl border border-white/10"
        >
          <div className="flex items-center justify-between pb-2 px-1">
            <span className="text-xs font-medium text-zinc-300">Reference Blueprint</span>
            <button
              type="button"
              onClick={onToggleReference}
              aria-label="Close reference photo"
              className="rounded-md p-1 text-zinc-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="overflow-hidden rounded-lg bg-zinc-900">
            <img
              src="/assets/aistudio/image_104f6194.png"
              alt="Reference widebody gunmetal muscle car front, side, rear, and wheel views"
              referrerPolicy="no-referrer"
              className="w-full h-auto block object-contain"
            />
          </div>
        </aside>
      )}

      {/* Unified Collapsible Bottom Control Dock (Zero Viewport Occlusion, Zero backdrop-filter over WebGL) */}
      <div className="pointer-events-none flex flex-col items-center w-full">
        {/* Collapse / Expand Handle */}
        <button
          type="button"
          onClick={onToggleDock}
          aria-expanded={!dockCollapsed}
          aria-controls="studio-control-dock"
          className="pointer-events-auto mb-2 inline-flex items-center gap-1.5 rounded-t-lg rounded-b-md bg-[#16181d] px-3.5 py-1.5 text-xs font-medium text-zinc-200 border border-white/10 hover:bg-[#20232b] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Show Controls</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Hide Controls</span>
            </>
          )}
        </button>

        {/* Main Dock Panel */}
        <section
          id="studio-control-dock"
          aria-label="3D Studio Controls"
          className={`pointer-events-auto w-full max-w-[960px] rounded-xl bg-[#14161a] text-zinc-100 border border-white/12 shadow-2xl transition-all duration-200 ${
            dockCollapsed
              ? 'opacity-0 translate-y-6 pointer-events-none h-0 overflow-hidden border-0 p-0'
              : 'opacity-100 translate-y-0 p-3.5 sm:p-4'
          }`}
        >
          {/* Dock Header Bar: 3 Primary Tabs + Night Mode + LEDs + Quick Download */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
            <div role="tablist" aria-label="Control categories" className="flex items-center gap-1 bg-[#1e2128] p-1 rounded-lg">
              <button
                type="button"
                role="tab"
                data-testid="tab-views"
                aria-selected={activeTab === 'camera'}
                onClick={() => onTabChange('camera')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'camera'
                    ? 'bg-white text-zinc-950'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Views</span>
              </button>

              <button
                type="button"
                role="tab"
                data-testid="tab-parts"
                aria-selected={activeTab === 'parts'}
                onClick={() => onTabChange('parts')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'parts'
                    ? 'bg-white text-zinc-950'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                {isPowersport ? (
                  <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <DoorOpen className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{isMoto ? 'Bike Parts & Pose' : isAtv ? 'ATV Parts & Pose' : 'Parts & Hood'}</span>
              </button>

              <button
                type="button"
                role="tab"
                data-testid="tab-export"
                aria-selected={activeTab === 'export'}
                onClick={() => onTabChange('export')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'export'
                    ? 'bg-white text-zinc-950'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Export GLB</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onToggleNightMode}
                aria-pressed={nightMode}
                data-testid="toggle-night-mode"
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  nightMode
                    ? 'bg-indigo-500/25 border-indigo-400/60 text-indigo-100'
                    : 'bg-[#222630] border-white/15 text-zinc-200 hover:bg-[#2a2f3c]'
                }`}
              >
                {nightMode ? (
                  <>
                    <Moon className="h-3.5 w-3.5 text-indigo-300" aria-hidden="true" />
                    <span>Night Mode</span>
                  </>
                ) : (
                  <>
                    <Sun className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                    <span>Day Studio</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onToggleLights}
                aria-pressed={lightsOn}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  lightsOn
                    ? 'bg-[#222630] border-white/20 text-white'
                    : 'bg-transparent border-white/10 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lightsOn ? 'Lights On' : 'Lights Off'}</span>
              </button>

              <button
                type="button"
                onClick={() => onExportPartGlb('full')}
                disabled={exportingKey !== null}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-60 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{exportingKey === 'full' ? 'Exporting...' : 'Download GLB'}</span>
              </button>
            </div>
          </div>

          {/* Tab Panel 1: Studio Camera Presets */}
          {activeTab === 'camera' && (
            <div className="pt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {CAMERA_PRESETS.map((preset) => {
                  const active = activePreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onSelectPreset(preset.id)}
                      aria-pressed={active}
                      className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 border cursor-pointer ${
                        active
                          ? 'bg-white text-zinc-950 border-white'
                          : 'bg-[#1d2027] text-zinc-200 border-white/10 hover:bg-[#272b35]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-zinc-400 hidden lg:block">
                {isMoto
                  ? 'N: Night · E: Fuel Tank · O: Kickstand · H: Hide'
                  : isAtv
                    ? 'N: Night · E: Cargo Hood · O: Steer Wheels · H: Hide'
                    : 'N: Night · E: Engine Roof · O: Doors · H: Hide'}
              </p>
            </div>
          )}

          {/* Tab Panel 2: Car Doors & Hood OR Motorcycle / ATV Pose & Modular Bodywork Detach */}
          {activeTab === 'parts' && (
            <div className="pt-3 flex flex-col gap-3">
              {isPowersport ? (
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={onToggleHood}
                      aria-pressed={hoodOpen}
                      data-testid="toggle-hood"
                      className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 border cursor-pointer ${
                        hoodOpen
                          ? 'bg-amber-500 text-zinc-950 border-amber-400'
                          : 'bg-white text-zinc-950 border-white hover:bg-zinc-200'
                      }`}
                    >
                      {isAtv
                        ? hoodOpen
                          ? 'Close Cargo Hood'
                          : 'Open Cargo Hood'
                        : hoodOpen
                          ? 'Lower Fuel Tank'
                          : 'Lift Fuel Tank'}
                    </button>

                    {isMoto && (
                      <button
                        type="button"
                        onClick={onToggleBikeKickstand}
                        aria-pressed={bikeKickstand}
                        data-testid="toggle-kickstand"
                        className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 border cursor-pointer ${
                          bikeKickstand
                            ? 'bg-amber-500/25 text-amber-200 border-amber-400/60'
                            : 'bg-[#232732] text-zinc-100 hover:bg-[#2d3240] border-white/15'
                        }`}
                      >
                        {bikeKickstand ? 'Kickstand: Parked Lean' : 'Kickstand: Upright'}
                      </button>
                    )}

                    <div
                      role="group"
                      aria-label="Handlebar steering lock"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#1d2027] p-0.5 border border-white/10"
                    >
                      {(
                        [
                          { dir: 1, label: 'Steer Left', testId: 'steer-left' },
                          { dir: 0, label: 'Center', testId: 'steer-center' },
                          { dir: -1, label: 'Steer Right', testId: 'steer-right' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.dir}
                          type="button"
                          onClick={() => onSetBikeSteer(opt.dir)}
                          aria-pressed={bikeSteer === opt.dir}
                          data-testid={opt.testId}
                          className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            bikeSteer === opt.dir
                              ? 'bg-white text-zinc-950'
                              : 'text-zinc-300 hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {(hoodOpen || bikeKickstand || bikeSteer !== 0) && (
                    <button
                      type="button"
                      onClick={() => {
                        if (hoodOpen) onToggleHood();
                        if (bikeKickstand) onToggleBikeKickstand();
                        onSetBikeSteer(0);
                      }}
                      className="text-xs font-medium text-zinc-400 hover:text-white underline underline-offset-4 cursor-pointer"
                    >
                      Reset pose
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={onToggleHood}
                      aria-pressed={hoodOpen}
                      data-testid="toggle-hood"
                      className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 border cursor-pointer ${
                        hoodOpen
                          ? 'bg-amber-500 text-zinc-950 border-amber-400'
                          : 'bg-white text-zinc-950 border-white hover:bg-zinc-200'
                      }`}
                    >
                      {hoodOpen ? 'Close Engine Roof' : 'Open Engine Roof'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onSetAllDoors(!allDoorsOpen)}
                      className="rounded-lg bg-[#232732] text-zinc-100 hover:bg-[#2d3240] border border-white/15 px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {allDoorsOpen ? 'Close All 4 Doors' : 'Open All 4 Doors'}
                    </button>

                    {DOOR_SPECS.map((door) => {
                      const isOpen = doorStates[door.id];
                      return (
                        <button
                          key={door.id}
                          type="button"
                          onClick={() => onToggleDoor(door.id)}
                          aria-pressed={isOpen}
                          className={`rounded-lg px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 border cursor-pointer ${
                            isOpen
                              ? 'bg-amber-500/20 text-amber-300 border-amber-400/50'
                              : 'bg-[#1d2027] text-zinc-200 border-white/10 hover:bg-[#272b35]'
                          }`}
                        >
                          {door.label.replace(' Door', '')} {isOpen ? '(Open)' : '(Closed)'}
                        </button>
                      );
                    })}
                  </div>

                  {(anyDoorOpen || hoodOpen) && (
                    <button
                      type="button"
                      onClick={() => {
                        onSetAllDoors(false);
                        if (hoodOpen) onToggleHood();
                      }}
                      className="text-xs font-medium text-zinc-400 hover:text-white underline underline-offset-4 cursor-pointer"
                    >
                      Close all
                    </button>
                  )}
                </div>
              )}

              <div className="flex items-center gap-3 pt-1">
                <label
                  htmlFor="explode-parts-slider"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300 whitespace-nowrap shrink-0"
                >
                  <Layers className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
                  <span>
                    {isAtv
                      ? 'Detach 8 ATV Parts (Bullbar · Racks · Fenders · Cargo Hood · Lights)'
                      : activeVehicle === 'harleyCruiser'
                        ? 'Detach 8 Cruiser Parts (Fenders · Saddle · Shotgun Pipes · Tank · Lights)'
                        : isMoto
                          ? 'Detach 8 Bike Parts (Fairings · Tank · Belly Pan · Tail · Lights)'
                          : 'Detach 8 Parts (Doors · Hood · Lights)'}
                  </span>
                </label>
                <input
                  id="explode-parts-slider"
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(explodeAmount * 100)}
                  onChange={(e) => onExplodeChange(Number(e.target.value) / 100)}
                  className="flex-1 accent-amber-500 cursor-pointer h-1.5 rounded-lg bg-zinc-700"
                />
                <span className="w-10 text-right font-mono text-xs text-zinc-300 tabular-nums">
                  {Math.round(explodeAmount * 100)}%
                </span>
              </div>
            </div>
          )}

          {/* Tab Panel 3: Binary GLB & 8-Part ZIP Exporter */}
          {activeTab === 'export' && (
            <div className="pt-3 flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onExportPartGlb('full')}
                  disabled={exportingKey !== null}
                  className="inline-flex items-center gap-2 rounded-lg bg-white text-zinc-950 hover:bg-zinc-200 disabled:opacity-60 px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {exportingKey === 'full' ? 'Building GLB...' : 'Full 8-Part Hierarchy (.glb)'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onExportZip}
                  disabled={exportingKey !== null}
                  className="inline-flex items-center gap-2 rounded-lg bg-amber-500 text-zinc-950 hover:bg-amber-400 disabled:opacity-60 px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Package className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {exportingKey === 'zip' ? 'Packaging ZIP...' : 'All 8 Separate GLBs (.zip)'}
                  </span>
                </button>
              </div>

              {/* Row 1 of Individual Separate Parts */}
              <div className="flex flex-wrap items-center gap-2">
                {coreExportParts.map((item) => {
                  const stat = stats?.parts.find((p) => p.id === item.id);
                  const isBusy = exportingKey === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onExportPartGlb(item.id)}
                      disabled={exportingKey !== null}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#1d2027] text-zinc-100 hover:bg-[#272b35] disabled:opacity-60 border border-white/12 px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Download className="h-3 w-3 text-amber-400" aria-hidden="true" />
                      <span>{isBusy ? 'Exporting...' : item.filename}</span>
                      {stat && (
                        <span className="font-mono text-[11px] text-zinc-400 tabular-nums">
                          {stat.triangles.toLocaleString()}t
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Row 2 of Individual Separate Parts: 4 Doors or 4 Motorcycle Bodywork Panels */}
              <div className="flex flex-wrap items-center gap-2">
                {activeSubParts.map((part) => {
                  const stat = stats?.parts.find((p) => p.id === part.id);
                  const isBusy = exportingKey === part.id;
                  return (
                    <button
                      key={part.id}
                      type="button"
                      onClick={() => onExportPartGlb(part.id)}
                      disabled={exportingKey !== null}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#1d2027] text-zinc-200 hover:bg-[#272b35] disabled:opacity-60 border border-white/10 px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Download className="h-3 w-3 text-zinc-400" aria-hidden="true" />
                      <span>{isBusy ? 'Exporting...' : `${part.nodeName}.glb`}</span>
                      {stat && (
                        <span className="font-mono text-[11px] text-zinc-400 tabular-nums">
                          {stat.triangles.toLocaleString()}t
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {(lastExportMessage || exportError) && (
                <p
                  role="status"
                  className={`text-xs font-medium ${
                    exportError ? 'text-red-400' : 'text-emerald-400'
                  }`}
                >
                  {exportError || lastExportMessage}
                </p>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export { formatBytes };
