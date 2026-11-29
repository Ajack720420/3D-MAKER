import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CustomizationSidebar } from './components/CustomizationSidebar';
import { QuincySidebar } from './components/QuincySidebar';
import { TopBar } from './components/TopBar';
import { ViewportToolbar } from './components/ViewportToolbar';
import {
  createDefaultQuincyConfig,
  parseQuincyConfigJson,
  QUINCY_STARTER_TEMPLATES,
  QuincyConfig,
  QuincyFormState,
  resolveQuincyParams,
  WeaponFaction,
} from './quincy/quincyTypes';
import { evolveVollstandigFromBase, generateRandomQuincyBow } from './quincy/randomizeQuincy';
import { exportWeaponGlb, exportWeaponJson, formatBytes } from './zanpakuto/exportWeapon';
import { WeaponMetrics } from './zanpakuto/proceduralMath';
import { generateRandomZanpakuto } from './zanpakuto/randomizeWeapon';
import {
  ActiveWeaponSubject,
  CameraViewId,
  createZanpakutoStudioScene,
  StudioSceneHandle,
} from './zanpakuto/studioScene';
import {
  createDefaultWeaponConfig,
  parseWeaponConfigJson,
  resolveWeaponParams,
  STARTER_TEMPLATES,
  TransformationState,
  WeaponConfig,
} from './zanpakuto/types';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const studioRef = useRef<StudioSceneHandle | null>(null);

  const [faction, setFaction] = useState<WeaponFaction>('shinigami');
  const [weaponConfig, setWeaponConfig] = useState<WeaponConfig>(() =>
    createDefaultWeaponConfig(),
  );
  const [quincyConfig, setQuincyConfig] = useState<QuincyConfig>(() =>
    createDefaultQuincyConfig(),
  );
  const [darkBackdrop, setDarkBackdrop] = useState(true);
  const [wireframe, setWireframe] = useState(false);
  const [showScaleRef, setShowScaleRef] = useState(false);
  const [activeCamera, setActiveCamera] = useState<CameraViewId>('full');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [metrics, setMetrics] = useState<WeaponMetrics | null>(null);
  const [exportingGlb, setExportingGlb] = useState(false);
  const [statusToast, setStatusToast] = useState<{ kind: 'ok' | 'error'; text: string } | null>(
    null,
  );
  const [contextLost, setContextLost] = useState(false);

  const resolvedParams = useMemo(() => resolveWeaponParams(weaponConfig), [weaponConfig]);
  const resolvedQuincy = useMemo(() => resolveQuincyParams(quincyConfig), [quincyConfig]);

  const activeSubject: ActiveWeaponSubject = useMemo(
    () =>
      faction === 'quincy'
        ? { faction: 'quincy', params: resolvedQuincy }
        : { faction: 'shinigami', params: resolvedParams },
    [faction, resolvedParams, resolvedQuincy],
  );

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkBackdrop);
  }, [darkBackdrop]);

  // Mount WebGLRenderer & Three.js studio scene exactly once
  const initialSubjectRef = useRef(activeSubject);
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const handle = createZanpakutoStudioScene(
      container,
      initialSubjectRef.current,
      {
        darkBackdrop: true,
        wireframe: false,
        showScaleRef: false,
      },
      () => setContextLost(true),
    );
    studioRef.current = handle;
    setMetrics(handle.updateSubject(initialSubjectRef.current));

    return () => {
      handle.dispose();
      studioRef.current = null;
    };
  }, []);

  // Push procedural updates to the mounted Three.js scene
  useEffect(() => {
    if (!studioRef.current) return;
    const nextMetrics = studioRef.current.updateSubject(activeSubject);
    setMetrics(nextMetrics);
  }, [activeSubject]);

  const showToast = useCallback((kind: 'ok' | 'error', text: string) => {
    setStatusToast({ kind, text });
  }, []);

  useEffect(() => {
    if (!statusToast) return;
    const timer = window.setTimeout(() => setStatusToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [statusToast]);

  const handleSelectState = useCallback((state: TransformationState) => {
    setWeaponConfig((prev) => ({ ...prev, activeState: state }));
  }, []);

  const handleSelectQuincyForm = useCallback((form: QuincyFormState) => {
    setQuincyConfig((prev) => ({ ...prev, activeForm: form }));
  }, []);

  const handleSelectCamera = useCallback((view: CameraViewId) => {
    setActiveCamera(view);
    studioRef.current?.setCameraView(view);
  }, []);

  const handleToggleBackdrop = useCallback(() => {
    setDarkBackdrop((prev) => {
      const next = !prev;
      studioRef.current?.setDarkBackdrop(next);
      return next;
    });
  }, []);

  const handleToggleWireframe = useCallback(() => {
    setWireframe((prev) => {
      const next = !prev;
      studioRef.current?.setWireframe(next);
      return next;
    });
  }, []);

  const handleToggleScaleRef = useCallback(() => {
    setShowScaleRef((prev) => {
      const next = !prev;
      studioRef.current?.setShowScaleRef(next);
      if (next) setActiveCamera('scale');
      return next;
    });
  }, []);

  const handleLoadTemplate = useCallback(
    (templateKey: string) => {
      const factory = STARTER_TEMPLATES[templateKey];
      if (!factory) return;
      setWeaponConfig((prev) => {
        const next = factory();
        next.activeState =
          templateKey === 'kurogane'
            ? prev.activeState
            : prev.activeState === 'sealed'
              ? 'shikai'
              : prev.activeState;
        return next;
      });
      showToast('ok', `Loaded ${templateKey} template`);
    },
    [showToast],
  );

  const handleLoadQuincyTemplate = useCallback(
    (templateKey: string) => {
      const factory = QUINCY_STARTER_TEMPLATES[templateKey];
      if (!factory) return;
      const next = factory();
      setQuincyConfig((prev) => ({
        ...next,
        activeForm: prev.activeForm,
      }));
      showToast('ok', `Loaded ${next.name} preset`);
    },
    [showToast],
  );

  const handleRandomizeZanpakuto = useCallback(() => {
    const next = generateRandomZanpakuto();
    setWeaponConfig((prev) => ({
      ...next,
      activeState: prev.activeState,
    }));
    showToast('ok', `Forged random Zanpakuto "${next.name}"`);
  }, [showToast]);

  const handleRandomizeQuincy = useCallback(() => {
    const next = generateRandomQuincyBow();
    setQuincyConfig((prev) => ({
      ...next,
      activeForm: prev.activeForm,
    }));
    showToast('ok', `Manifested random Spirit Bow "${next.name}"`);
  }, [showToast]);

  const handleRandomizeActive = useCallback(() => {
    if (faction === 'quincy') {
      handleRandomizeQuincy();
    } else {
      handleRandomizeZanpakuto();
    }
  }, [faction, handleRandomizeQuincy, handleRandomizeZanpakuto]);

  const handleEvolveVollstandig = useCallback(() => {
    setQuincyConfig((prev) => evolveVollstandigFromBase(prev));
    showToast('ok', 'Synced Vollständig evolution from Base Spirit Bow');
  }, [showToast]);

  const handleExportGlb = useCallback(async () => {
    const root = studioRef.current?.getWeaponRoot();
    if (!root) {
      showToast('error', '3D weapon mesh is not ready yet.');
      return;
    }
    setExportingGlb(true);
    try {
      const meta =
        faction === 'quincy'
          ? { name: quincyConfig.name, stateLabel: quincyConfig.activeForm }
          : { name: weaponConfig.name, stateLabel: weaponConfig.activeState };
      const res = await exportWeaponGlb(root, meta);
      showToast('ok', `Exported ${res.filename} (${formatBytes(res.bytes)}) · Pivot (0,0,0)`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'GLB export failed.');
    } finally {
      setExportingGlb(false);
    }
  }, [faction, quincyConfig, weaponConfig, showToast]);

  const handleExportJson = useCallback(() => {
    try {
      const res =
        faction === 'quincy'
          ? exportWeaponJson(quincyConfig, 'quincyConfig')
          : exportWeaponJson(weaponConfig, 'weaponConfig');
      showToast('ok', `Downloaded ${res.filename} (${formatBytes(res.bytes)})`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'JSON export failed.');
    }
  }, [faction, quincyConfig, weaponConfig, showToast]);

  const handleImportJson = useCallback(
    (rawText: string) => {
      try {
        const rawObj = JSON.parse(rawText) as { weaponSystem?: string };
        if (rawObj?.weaponSystem === 'quincy') {
          const parsedQ = parseQuincyConfigJson(rawText);
          setQuincyConfig(parsedQ);
          setFaction('quincy');
          showToast('ok', `Imported Quincy bow "${parsedQ.name}"`);
        } else {
          const parsed = parseWeaponConfigJson(rawText);
          setWeaponConfig(parsed);
          setFaction('shinigami');
          showToast('ok', `Imported "${parsed.name}" configuration`);
        }
      } catch (err) {
        showToast('error', err instanceof Error ? err.message : 'Invalid configuration JSON');
      }
    },
    [showToast],
  );

  // Keyboard shortcuts for rapid iteration
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const k = e.key.toLowerCase();
      if (faction === 'quincy') {
        if (k === '1') handleSelectQuincyForm('base');
        else if (k === '2') handleSelectQuincyForm('vollstandig');
      } else {
        if (k === '1') handleSelectState('sealed');
        else if (k === '2') handleSelectState('shikai');
        else if (k === '3') handleSelectState('bankai');
      }
      if (k === 'w') handleToggleWireframe();
      else if (k === 'r') handleToggleScaleRef();
      else if (k === 'l') handleToggleBackdrop();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    faction,
    handleSelectState,
    handleSelectQuincyForm,
    handleToggleWireframe,
    handleToggleScaleRef,
    handleToggleBackdrop,
  ]);

  const isQuincy = faction === 'quincy';
  const hudTitle = isQuincy ? quincyConfig.name : weaponConfig.name;
  const hudStateLabel = isQuincy
    ? quincyConfig.activeForm === 'base'
      ? 'Spirit Bow'
      : 'Vollständig'
    : weaponConfig.activeState;
  const hudInheritanceLine = isQuincy
    ? quincyConfig.activeForm === 'base'
      ? resolvedQuincy.riser.materialMode === 'pure_reishi'
        ? 'Pure Reishi construction'
        : resolvedQuincy.riser.materialMode === 'hybrid'
          ? 'Hybrid Sternritter & Reishi'
          : 'Physical Sternritter bow'
      : resolvedQuincy.inheritance.colorsInherited && resolvedQuincy.inheritance.riserInherited
        ? 'Palette & cross locked to Spirit Bow'
        : 'Custom Vollständig overrides active'
    : weaponConfig.activeState === 'sealed'
      ? 'Base theme definition'
      : resolvedParams.inheritance.colorsInherited && resolvedParams.inheritance.hiltInherited
        ? 'Hilt & palette locked to Sealed'
        : 'Custom state overrides active';

  return (
    <div
      data-weapon-faction={faction}
      data-weapon-state={isQuincy ? quincyConfig.activeForm : weaponConfig.activeState}
      data-archetype={isQuincy ? resolvedQuincy.archetype : resolvedParams.archetype}
      className={`h-screen w-screen flex flex-col overflow-hidden ${
        darkBackdrop ? 'bg-[#0e1015] text-zinc-100' : 'bg-[#e9ecf0] text-zinc-900'
      }`}
    >
      <TopBar
        faction={faction}
        onSelectFaction={setFaction}
        activeState={weaponConfig.activeState}
        onSelectState={handleSelectState}
        activeQuincyForm={quincyConfig.activeForm}
        onSelectQuincyForm={handleSelectQuincyForm}
        onRandomize={handleRandomizeActive}
        onExportGlb={handleExportGlb}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        exportingGlb={exportingGlb}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((o) => !o)}
        darkBackdrop={darkBackdrop}
      />

      <main className="flex-1 min-h-0 flex relative overflow-hidden">
        {/* Interactive 3D Cel-Shaded Viewport */}
        <div className="flex-1 min-w-0 relative overflow-hidden">
          <div
            ref={mountRef}
            data-testid="zanpakuto-canvas-mount"
            className="w-full h-full cursor-grab active:cursor-grabbing"
          />

          {/* Subtle Top-Left State & Inheritance Context Line (Unboxed, Zero-Pill) */}
          <div
            className={`pointer-events-none absolute top-4 left-5 z-10 select-none ${
              darkBackdrop ? 'text-zinc-200' : 'text-zinc-800'
            }`}
          >
            <div className="font-display text-base font-semibold leading-tight">{hudTitle}</div>
            <div
              className={`text-xs mt-0.5 flex items-center gap-2 ${
                darkBackdrop ? 'text-zinc-400' : 'text-zinc-600'
              }`}
            >
              <span className="capitalize font-medium">{hudStateLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{hudInheritanceLine}</span>
            </div>
          </div>

          {/* Export / Import Feedback Banner */}
          {statusToast && (
            <div
              role="status"
              className={`absolute top-4 right-5 z-20 px-3.5 py-2 rounded border text-xs font-medium shadow-md ${
                statusToast.kind === 'error'
                  ? 'bg-red-950 border-red-700 text-red-100'
                  : darkBackdrop
                    ? 'bg-[#151922] border-zinc-700 text-zinc-100'
                    : 'bg-white border-zinc-300 text-zinc-900'
              }`}
            >
              {statusToast.text}
            </div>
          )}

          {/* WebGL Context Lost Fallback */}
          {contextLost && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-zinc-950/90 p-6">
              <div className="max-w-sm text-center space-y-3">
                <h2 className="font-display text-lg font-semibold text-white">
                  3D Viewport Paused
                </h2>
                <p className="text-xs text-zinc-400">
                  The WebGL rendering context was interrupted. Reload the page to restore the 3D forge.
                </p>
              </div>
            </div>
          )}

          <ViewportToolbar
            faction={faction}
            activeCamera={activeCamera}
            onSelectCamera={handleSelectCamera}
            darkBackdrop={darkBackdrop}
            onToggleBackdrop={handleToggleBackdrop}
            wireframe={wireframe}
            onToggleWireframe={handleToggleWireframe}
            showScaleRef={showScaleRef}
            onToggleScaleRef={handleToggleScaleRef}
            metrics={metrics}
          />
        </div>

        {/* Collapsible Procedural Customization Sidebar */}
        {sidebarOpen &&
          (isQuincy ? (
            <QuincySidebar
              config={quincyConfig}
              resolved={resolvedQuincy}
              darkBackdrop={darkBackdrop}
              onChangeConfig={setQuincyConfig}
              onSelectForm={handleSelectQuincyForm}
              onLoadTemplate={handleLoadQuincyTemplate}
              onRandomize={handleRandomizeQuincy}
              onEvolveVollstandig={handleEvolveVollstandig}
            />
          ) : (
            <CustomizationSidebar
              config={weaponConfig}
              resolved={resolvedParams}
              darkBackdrop={darkBackdrop}
              onChangeConfig={setWeaponConfig}
              onSelectState={handleSelectState}
              onLoadTemplate={handleLoadTemplate}
              onRandomize={handleRandomizeZanpakuto}
            />
          ))}
      </main>
    </div>
  );
}
