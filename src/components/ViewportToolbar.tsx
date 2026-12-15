import React from 'react';
import { Grid3X3, Moon, Ruler, Sun } from 'lucide-react';
import { DetroitCameraViewId } from '../detroit/detroitStudioScene';
import { DetroitAssetMetrics, StudioMode } from '../detroit/detroitTypes';
import { WeaponMetrics } from '../zanpakuto/proceduralMath';
import { CameraViewId } from '../zanpakuto/studioScene';

interface ViewportToolbarProps {
  studioMode: StudioMode;
  activeCamera: CameraViewId;
  onSelectCamera: (view: CameraViewId) => void;
  detroitCamera: DetroitCameraViewId;
  onSelectDetroitCamera: (view: DetroitCameraViewId) => void;
  darkBackdrop: boolean;
  onToggleBackdrop: () => void;
  wireframe: boolean;
  onToggleWireframe: () => void;
  showScaleRef: boolean;
  onToggleScaleRef: () => void;
  metrics: WeaponMetrics | null;
  detroitMetrics: DetroitAssetMetrics | null;
}

export const ViewportToolbar: React.FC<ViewportToolbarProps> = ({
  studioMode,
  activeCamera,
  onSelectCamera,
  detroitCamera,
  onSelectDetroitCamera,
  darkBackdrop,
  onToggleBackdrop,
  wireframe,
  onToggleWireframe,
  showScaleRef,
  onToggleScaleRef,
  metrics,
  detroitMetrics,
}) => {
  const isRealistic = studioMode === 'realistic';
  const isQuincy = studioMode === 'quincy';

  const weaponViews: Array<{ id: CameraViewId; label: string }> = isQuincy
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

  const detroitViews: Array<{ id: DetroitCameraViewId; label: string }> = [
    { id: 'hero', label: '3/4 Hero' },
    { id: 'front', label: 'Front' },
    { id: 'side', label: 'Side' },
    { id: 'closeup', label: 'Close-Up' },
    { id: 'scale', label: 'Scale' },
  ];

  const barSurface = darkBackdrop
    ? 'bg-[#12151c] border-zinc-800 text-zinc-200'
    : 'bg-[#f8f9fb] border-zinc-300 text-zinc-800';

  const dividerColor = darkBackdrop ? 'bg-zinc-800' : 'bg-zinc-300';

  const toggleBtnClass = (active: boolean) => {
    if (active) {
      return darkBackdrop ? 'bg-zinc-100 text-zinc-950' : 'bg-zinc-900 text-white';
    }
    return darkBackdrop
      ? 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800'
      : 'text-zinc-600 hover:text-zinc-950 hover:bg-zinc-200';
  };

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-3.5 z-10 flex flex-col items-center px-3">
      <div
        className={`pointer-events-auto flex flex-nowrap items-center justify-center gap-1 px-2 py-1.5 rounded-lg border shadow-lg ${barSurface}`}
      >
        {/* Camera Preset Selector */}
        <div className="flex items-center gap-0.5" role="group" aria-label="Camera views">
          {isRealistic
            ? detroitViews.map((view) => (
                <button
                  key={view.id}
                  type="button"
                  onClick={() => onSelectDetroitCamera(view.id)}
                  aria-pressed={detroitCamera === view.id}
                  className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${toggleBtnClass(
                    detroitCamera === view.id,
                  )}`}
                >
                  {view.label}
                </button>
              ))
            : weaponViews.map((view) => (
                <button
                  key={view.id}
                  type="button"
                  onClick={() => onSelectCamera(view.id)}
                  aria-pressed={activeCamera === view.id}
                  className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${toggleBtnClass(
                    activeCamera === view.id,
                  )}`}
                >
                  {view.label}
                </button>
              ))}
        </div>

        <div className={`w-px h-4 mx-0.5 ${dividerColor}`} aria-hidden="true" />

        {/* Viewport Display Toggles */}
        <div className="flex items-center gap-0.5" role="group" aria-label="Viewport display options">
          <button
            type="button"
            onClick={onToggleScaleRef}
            aria-pressed={showScaleRef}
            className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${toggleBtnClass(
              showScaleRef,
            )}`}
          >
            <Ruler className="w-3 h-3" aria-hidden="true" />
            <span>1.75m</span>
          </button>

          <button
            type="button"
            onClick={onToggleWireframe}
            aria-pressed={wireframe}
            className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${toggleBtnClass(
              wireframe,
            )}`}
          >
            <Grid3X3 className="w-3 h-3" aria-hidden="true" />
            <span>Wireframe</span>
          </button>

          <button
            type="button"
            onClick={onToggleBackdrop}
            aria-label={darkBackdrop ? 'Switch to light studio backdrop' : 'Switch to dark studio backdrop'}
            className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${toggleBtnClass(
              false,
            )}`}
          >
            {darkBackdrop ? (
              <>
                <Sun className="w-3 h-3" aria-hidden="true" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3 h-3" aria-hidden="true" />
                <span>Dark</span>
              </>
            )}
          </button>
        </div>

        {/* Unboxed Tabular Spec Readout */}
        {isRealistic && detroitMetrics && (
          <>
            <div className={`hidden lg:block w-px h-4 mx-0.5 ${dividerColor}`} aria-hidden="true" />
            <div
              className={`hidden lg:flex items-center gap-1.5 px-1 text-[11px] font-mono whitespace-nowrap ${
                darkBackdrop ? 'text-zinc-400' : 'text-zinc-600'
              }`}
              data-testid="detroit-metrics"
            >
              <span>
                {detroitMetrics.dimensionsMeters[0].toFixed(2)}×
                {detroitMetrics.dimensionsMeters[1].toFixed(2)}×
                {detroitMetrics.dimensionsMeters[2].toFixed(2)}m
              </span>
              <span aria-hidden="true">·</span>
              <span>{detroitMetrics.triangleCount.toLocaleString()} tris</span>
              <span aria-hidden="true">·</span>
              <span>{detroitMetrics.partCount} nodes</span>
              <span aria-hidden="true">·</span>
              <span>Pivot (0,0,0)</span>
            </div>
          </>
        )}

        {!isRealistic && metrics && (
          <>
            <div className={`hidden lg:block w-px h-4 mx-0.5 ${dividerColor}`} aria-hidden="true" />
            <div
              className={`hidden lg:flex items-center gap-1.5 px-1 text-[11px] font-mono whitespace-nowrap ${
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
