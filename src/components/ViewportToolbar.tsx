import React from 'react';
import { Grid3X3, Moon, Ruler, Sun } from 'lucide-react';
import { WeaponFaction } from '../quincy/quincyTypes';
import { WeaponMetrics } from '../zanpakuto/proceduralMath';
import { CameraViewId } from '../zanpakuto/studioScene';

interface ViewportToolbarProps {
  faction: WeaponFaction;
  activeCamera: CameraViewId;
  onSelectCamera: (view: CameraViewId) => void;
  darkBackdrop: boolean;
  onToggleBackdrop: () => void;
  wireframe: boolean;
  onToggleWireframe: () => void;
  showScaleRef: boolean;
  onToggleScaleRef: () => void;
  metrics: WeaponMetrics | null;
}

export const ViewportToolbar: React.FC<ViewportToolbarProps> = ({
  faction,
  activeCamera,
  onSelectCamera,
  darkBackdrop,
  onToggleBackdrop,
  wireframe,
  onToggleWireframe,
  showScaleRef,
  onToggleScaleRef,
  metrics,
}) => {
  const cameraViews: Array<{ id: CameraViewId; label: string }> =
    faction === 'quincy'
      ? [
          { id: 'full', label: 'Full' },
          { id: 'blade', label: 'Limbs' },
          { id: 'hilt', label: 'Riser' },
          { id: 'scale', label: 'Scale' },
        ]
      : [
          { id: 'full', label: 'Full' },
          { id: 'blade', label: 'Blade' },
          { id: 'hilt', label: 'Hilt' },
          { id: 'scale', label: 'Scale' },
        ];

  const barSurface = darkBackdrop
    ? 'bg-[#12151c] border-zinc-800 text-zinc-200'
    : 'bg-[#f8f9fb] border-zinc-300 text-zinc-800';

  const dividerColor = darkBackdrop ? 'bg-zinc-800' : 'bg-zinc-300';

  const toggleBtnClass = (active: boolean) => {
    if (active) {
      return darkBackdrop
        ? 'bg-zinc-100 text-zinc-950'
        : 'bg-zinc-900 text-white';
    }
    return darkBackdrop
      ? 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800'
      : 'text-zinc-600 hover:text-zinc-950 hover:bg-zinc-200';
  };

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-4 z-10 flex flex-col items-center gap-2 px-4">
      <div
        className={`pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border shadow-lg ${barSurface}`}
      >
        {/* Camera Preset Selector */}
        <div className="flex items-center gap-1" role="group" aria-label="Camera views">
          {cameraViews.map((view) => (
            <button
              key={view.id}
              type="button"
              onClick={() => onSelectCamera(view.id)}
              aria-pressed={activeCamera === view.id}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${toggleBtnClass(
                activeCamera === view.id,
              )}`}
            >
              {view.label}
            </button>
          ))}
        </div>

        <div className={`w-px h-4 mx-1 ${dividerColor}`} aria-hidden="true" />

        {/* Viewport Display Toggles */}
        <div className="flex items-center gap-1" role="group" aria-label="Viewport display options">
          <button
            type="button"
            onClick={onToggleScaleRef}
            aria-pressed={showScaleRef}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${toggleBtnClass(
              showScaleRef,
            )}`}
          >
            <Ruler className="w-3.5 h-3.5" aria-hidden="true" />
            <span>1.75m Figure</span>
          </button>

          <button
            type="button"
            onClick={onToggleWireframe}
            aria-pressed={wireframe}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${toggleBtnClass(
              wireframe,
            )}`}
          >
            <Grid3X3 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Wireframe</span>
          </button>

          <button
            type="button"
            onClick={onToggleBackdrop}
            aria-label={darkBackdrop ? 'Switch to light studio backdrop' : 'Switch to dark studio backdrop'}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${toggleBtnClass(
              false,
            )}`}
          >
            {darkBackdrop ? (
              <>
                <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Light Studio</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Dark Studio</span>
              </>
            )}
          </button>
        </div>

        {/* Unboxed Tabular Spec Readout */}
        {metrics && (
          <>
            <div className={`hidden md:block w-px h-4 mx-1 ${dividerColor}`} aria-hidden="true" />
            <div
              className={`hidden md:flex items-center gap-2 px-1.5 text-[11px] font-mono ${
                darkBackdrop ? 'text-zinc-400' : 'text-zinc-600'
              }`}
              data-testid="weapon-metrics"
            >
              <span>{metrics.totalLengthMeters.toFixed(2)}m</span>
              <span aria-hidden="true">·</span>
              <span>{metrics.triangleCount.toLocaleString()} tris</span>
              <span aria-hidden="true">·</span>
              <span>Pivot (0,0,0)</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
