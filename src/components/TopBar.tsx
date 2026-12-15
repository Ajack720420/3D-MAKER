import React, { useRef } from 'react';
import {
  Dices,
  Download,
  FileJson,
  FolderArchive,
  PackageCheck,
  PanelRightClose,
  PanelRightOpen,
  Upload,
} from 'lucide-react';
import { DETROIT_KITS, KitId, StudioMode } from '../detroit/detroitTypes';
import { QuincyFormState } from '../quincy/quincyTypes';
import { TransformationState } from '../zanpakuto/types';

interface TopBarProps {
  studioMode: StudioMode;
  onSelectStudioMode: (mode: StudioMode) => void;
  // Realistic PBR mode props
  activeKit: KitId;
  onSelectKit: (kitId: KitId) => void;
  onExportKitZip: () => void;
  exportingZip: boolean;
  onExportAllKitsZip: () => void;
  exportingAllZip: boolean;
  // Weapon mode props
  activeState: TransformationState;
  onSelectState: (state: TransformationState) => void;
  activeQuincyForm: QuincyFormState;
  onSelectQuincyForm: (form: QuincyFormState) => void;
  onRandomize: () => void;
  onExportGlb: () => void;
  onExportJson: () => void;
  onImportJson: (text: string) => void;
  exportingGlb: boolean;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  darkBackdrop: boolean;
}

const SHINIGAMI_TABS: Array<{ id: TransformationState; label: string }> = [
  { id: 'sealed', label: 'Sealed' },
  { id: 'shikai', label: 'Shikai' },
  { id: 'bankai', label: 'Bankai' },
];

const QUINCY_TABS: Array<{ id: QuincyFormState; label: string }> = [
  { id: 'base', label: 'Spirit Bow' },
  { id: 'vollstandig', label: 'Vollständig' },
];

export const TopBar: React.FC<TopBarProps> = ({
  studioMode,
  onSelectStudioMode,
  activeKit,
  onSelectKit,
  onExportKitZip,
  exportingZip,
  onExportAllKitsZip,
  exportingAllZip,
  activeState,
  onSelectState,
  activeQuincyForm,
  onSelectQuincyForm,
  onRandomize,
  onExportGlb,
  onExportJson,
  onImportJson,
  exportingGlb,
  sidebarOpen,
  onToggleSidebar,
  darkBackdrop,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportJson(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const isRealistic = studioMode === 'realistic';
  const isQuincy = studioMode === 'quincy';

  return (
    <header
      className={`h-14 shrink-0 flex items-center justify-between gap-1.5 px-2.5 border-b z-20 transition-colors ${
        darkBackdrop
          ? 'bg-[#12151c] border-zinc-800 text-zinc-100'
          : 'bg-[#f8f9fb] border-zinc-200 text-zinc-900'
      }`}
    >
      {/* Zone 1: Studio Brand + Render Mode Switcher */}
      <div className="flex items-center gap-1.5 shrink-0">
        <span className="font-display text-xs 2xl:text-sm font-bold tracking-tight whitespace-nowrap">
          {isRealistic ? (
            <>
              <span className="2xl:hidden">PBR Forge</span>
              <span className="hidden 2xl:inline">Tales of a YN · PBR Forge</span>
            </>
          ) : (
            'Zanpakuto Maker'
          )}
        </span>

        <div
          role="group"
          aria-label="Rendering studio mode"
          className={`flex items-center p-0.5 rounded-md border ${
            darkBackdrop
              ? 'bg-[#0b0d12] border-zinc-800'
              : 'bg-zinc-200/80 border-zinc-300'
          }`}
        >
          <button
            type="button"
            aria-pressed={isRealistic}
            onClick={() => onSelectStudioMode('realistic')}
            className={`px-1.5 2xl:px-2 py-1 text-[10.5px] 2xl:text-[11px] font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isRealistic
                ? 'bg-amber-500 text-slate-950'
                : darkBackdrop
                  ? 'text-zinc-400 hover:text-zinc-100'
                  : 'text-zinc-600 hover:text-zinc-950'
            }`}
          >
            Realistic PBR
          </button>
          <button
            type="button"
            aria-pressed={studioMode === 'shinigami'}
            onClick={() => onSelectStudioMode('shinigami')}
            className={`px-1.5 2xl:px-2 py-1 text-[10.5px] 2xl:text-[11px] font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              studioMode === 'shinigami'
                ? 'bg-red-600 text-white'
                : darkBackdrop
                  ? 'text-zinc-400 hover:text-zinc-100'
                  : 'text-zinc-600 hover:text-zinc-950'
            }`}
          >
            Shinigami
          </button>
          <button
            type="button"
            aria-pressed={isQuincy}
            onClick={() => onSelectStudioMode('quincy')}
            className={`px-1.5 2xl:px-2 py-1 text-[10.5px] 2xl:text-[11px] font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isQuincy
                ? 'bg-sky-500 text-slate-950'
                : darkBackdrop
                  ? 'text-zinc-400 hover:text-zinc-100'
                  : 'text-zinc-600 hover:text-zinc-950'
            }`}
          >
            Quincy
          </button>
        </div>
      </div>

      {/* Zone 2: Kit Selector (Realistic PBR) OR Transformation Tabs (Weapon modes) */}
      <nav
        aria-label={isRealistic ? 'Detroit asset kits' : isQuincy ? 'Quincy bow form' : 'Transformation state'}
        className={`flex items-center gap-0.5 min-w-0 overflow-x-auto p-0.5 rounded-md border ${
          darkBackdrop
            ? 'bg-[#0b0d12] border-zinc-800'
            : 'bg-zinc-200/80 border-zinc-300'
        }`}
      >
        {isRealistic
          ? DETROIT_KITS.map((kit) => {
              const isActive = activeKit === kit.id;
              return (
                <button
                  key={kit.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onSelectKit(kit.id)}
                  className={`px-1 2xl:px-1.5 py-1 text-[10px] 2xl:text-[11px] font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-amber-500 text-slate-950'
                      : darkBackdrop
                        ? 'text-zinc-400 hover:text-zinc-100'
                        : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  {kit.shortLabel}
                </button>
              );
            })
          : isQuincy
            ? QUINCY_TABS.map((tab) => {
                const isActive = activeQuincyForm === tab.id;
                const activeStyles =
                  tab.id === 'vollstandig'
                    ? 'bg-sky-500 text-slate-950'
                    : darkBackdrop
                      ? 'bg-zinc-100 text-zinc-950'
                      : 'bg-zinc-900 text-white';
                const idleStyles = darkBackdrop
                  ? 'text-zinc-400 hover:text-zinc-100'
                  : 'text-zinc-600 hover:text-zinc-950';
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => onSelectQuincyForm(tab.id)}
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive ? activeStyles : idleStyles
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })
            : SHINIGAMI_TABS.map((tab) => {
                const isActive = activeState === tab.id;
                const activeStyles =
                  tab.id === 'bankai'
                    ? 'bg-red-600 text-white'
                    : tab.id === 'shikai'
                      ? 'bg-sky-600 text-white'
                      : darkBackdrop
                        ? 'bg-zinc-100 text-zinc-950'
                        : 'bg-zinc-900 text-white';
                const idleStyles = darkBackdrop
                  ? 'text-zinc-400 hover:text-zinc-100'
                  : 'text-zinc-600 hover:text-zinc-950';
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => onSelectState(tab.id)}
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive ? activeStyles : idleStyles
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
      </nav>

      {/* Zone 3: Unity 6 Export Actions & Inspector Toggle */}
      <div className="flex items-center gap-1.5 shrink-0">
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileChange}
          className="hidden"
          aria-label="Import weapon configuration JSON file"
        />

        {isRealistic ? (
          <>
            <button
              type="button"
              onClick={onExportAllKitsZip}
              disabled={exportingAllZip || exportingZip}
              title={`Export all ${DETROIT_KITS.length} robbery kits + Unity 6 C# importer script`}
              className={`hidden xl:inline-flex items-center gap-1 px-1.5 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
                darkBackdrop
                  ? 'border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800'
                  : 'border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-100'
              }`}
            >
              <PackageCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{exportingAllZip ? 'Packing...' : 'All Kits'}</span>
            </button>

            <button
              type="button"
              onClick={onExportKitZip}
              disabled={exportingZip || exportingAllZip}
              className={`inline-flex items-center gap-1 px-1.5 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
                darkBackdrop
                  ? 'border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800'
                  : 'border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-100'
              }`}
            >
              <FolderArchive className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{exportingZip ? 'Packing...' : 'Kit ZIP'}</span>
            </button>

            <button
              type="button"
              onClick={onExportJson}
              className={`hidden xl:inline-flex items-center gap-1 px-1.5 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                darkBackdrop
                  ? 'border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800'
                  : 'border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-100'
              }`}
            >
              <FileJson className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Manifest</span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onRandomize}
              title={isQuincy ? 'Randomize coherent Quincy Spirit Bow' : 'Randomize coherent Zanpakuto'}
              aria-label={isQuincy ? 'Randomize Quincy Bow' : 'Randomize Zanpakuto'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isQuincy
                  ? darkBackdrop
                    ? 'border-sky-500/40 bg-sky-500/15 text-sky-300 hover:bg-sky-500/25'
                    : 'border-sky-400 bg-sky-50 text-sky-700 hover:bg-sky-100'
                  : darkBackdrop
                    ? 'border-red-500/40 bg-red-500/15 text-red-300 hover:bg-red-500/25'
                    : 'border-red-300 bg-red-50 text-red-700 hover:bg-red-100'
              }`}
            >
              <Dices className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Randomize</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Import JSON preset"
              aria-label="Import JSON preset"
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                darkBackdrop
                  ? 'border-zinc-700 text-zinc-300 hover:bg-zinc-800 hover:text-white'
                  : 'border-zinc-300 text-zinc-700 hover:bg-zinc-200 hover:text-zinc-950'
              }`}
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Import</span>
            </button>

            <button
              type="button"
              onClick={onExportJson}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                darkBackdrop
                  ? 'border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800'
                  : 'border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-100'
              }`}
            >
              <FileJson className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export JSON</span>
            </button>
          </>
        )}

        <button
          type="button"
          onClick={onExportGlb}
          disabled={exportingGlb}
          className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            isRealistic
              ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
              : isQuincy
                ? 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                : 'bg-red-600 text-white hover:bg-red-500'
          }`}
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{exportingGlb ? 'Exporting...' : 'Export GLB'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label={sidebarOpen ? 'Hide inspector panel' : 'Show inspector panel'}
          title={sidebarOpen ? 'Hide inspector panel' : 'Show inspector panel'}
          className={`p-1.5 rounded border transition-colors cursor-pointer ${
            darkBackdrop
              ? 'border-zinc-700 text-zinc-300 hover:bg-zinc-800 hover:text-white'
              : 'border-zinc-300 text-zinc-700 hover:bg-zinc-200 hover:text-zinc-950'
          }`}
        >
          {sidebarOpen ? (
            <PanelRightClose className="w-4 h-4" aria-hidden="true" />
          ) : (
            <PanelRightOpen className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>
    </header>
  );
};
