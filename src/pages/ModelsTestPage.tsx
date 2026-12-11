import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Box,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Grid3x3,
  Moon,
  Move3d,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import {
  ExternalGlbAsset,
  ModelMetrics,
  ModelViewerCanvas,
  ModelViewerCanvasHandle,
  StudioLightingPreset,
} from '../components/ModelViewerCanvas';
import {
  MODEL_CATALOG,
  ModelCatalogCategory,
  StudioAnimMode,
} from '../three/modelCatalog';

interface ModelsTestPageProps {
  onNavigateHome: () => void;
}

const CATEGORY_OPTIONS: Array<{ id: ModelCatalogCategory; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'characters', label: 'Personagens' },
  { id: 'animals', label: 'Animais' },
  { id: 'buildings', label: 'Construções' },
  { id: 'props', label: 'Mobília' },
  { id: 'nature', label: 'Natureza' },
];

const ANIM_MODE_OPTIONS: Array<{ id: StudioAnimMode; label: string }> = [
  { id: 'idle', label: 'Parado' },
  { id: 'move', label: 'Movimento' },
  { id: 'action', label: 'Ação' },
  { id: 'celebrate', label: 'Festa' },
];

const SPEED_OPTIONS = [0.5, 1.0, 1.5, 2.0];

const CLIP_LABEL_MAP: Record<string, string> = {
  idle: 'Parado',
  walk: 'Caminhada',
  run: 'Corrida',
  prance: 'Trote Festivo',
  gallop: 'Galope',
  wave: 'Acenar',
  work: 'Trabalhar',
  graze: 'Pastando',
  celebrate: 'Comemoração',
};

function formatGlbClipLabel(clipName: string): string {
  return CLIP_LABEL_MAP[clipName.trim().toLowerCase()] ?? clipName;
}

export function ModelsTestPage({ onNavigateHome }: ModelsTestPageProps) {
  const viewerRef = useRef<ModelViewerCanvasHandle | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [category, setCategory] = useState<ModelCatalogCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedModelId, setSelectedModelId] = useState<string>(
    'elf_lowpoly_blender'
  );
  const [variantMap, setVariantMap] = useState<Record<string, string>>({});

  const [importedAssets, setImportedAssets] = useState<ExternalGlbAsset[]>([]);
  const [activeExternalId, setActiveExternalId] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const [animMode, setAnimMode] = useState<StudioAnimMode>('idle');
  const [animPlaying, setAnimPlaying] = useState(true);
  const [animSpeed, setAnimSpeed] = useState(1.0);
  const [activeClipIndex, setActiveClipIndex] = useState(0);

  const [lightingPreset, setLightingPreset] =
    useState<StudioLightingPreset>('studio');
  const [showGrid, setShowGrid] = useState(true);
  const [showAxes, setShowAxes] = useState(false);
  const [showBounds, setShowBounds] = useState(false);
  const [wireframe, setWireframe] = useState(false);
  const [turntable, setTurntable] = useState(false);

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [metrics, setMetrics] = useState<ModelMetrics>({
    width: 0,
    height: 0,
    depth: 0,
    meshCount: 0,
    triangleCount: 0,
    materialCount: 0,
    clipNames: [],
  });

  // Clean up created object URLs on unmount
  const importedAssetsRef = useRef(importedAssets);
  importedAssetsRef.current = importedAssets;
  useEffect(() => {
    return () => {
      importedAssetsRef.current.forEach((asset) => {
        URL.revokeObjectURL(asset.url);
      });
    };
  }, []);

  // Keyboard shortcuts (R = reset camera, Space = play/pause animation)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')
      ) {
        return;
      }
      if (e.key === 'r' || e.key === 'R') {
        viewerRef.current?.resetCamera();
      } else if (e.code === 'Space') {
        e.preventDefault();
        setAnimPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filteredModels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MODEL_CATALOG.filter((item) => {
      const catOk = category === 'all' || item.category === category;
      if (!catOk) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q)
      );
    });
  }, [category, searchQuery]);

  const activeEntry = useMemo(
    () => MODEL_CATALOG.find((m) => m.id === selectedModelId) ?? MODEL_CATALOG[0],
    [selectedModelId]
  );

  const activeExternalAsset = useMemo(
    () => importedAssets.find((a) => a.id === activeExternalId) ?? null,
    [importedAssets, activeExternalId]
  );

  const selectedVariantId =
    variantMap[activeEntry.id] ?? activeEntry.defaultVariant;

  const handleSelectBuiltinModel = useCallback((id: string) => {
    setActiveExternalId(null);
    setSelectedModelId(id);
    setActiveClipIndex(0);
    setLoadError(null);
    if (window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  }, []);

  const handleSelectVariant = useCallback(
    (variantId: string) => {
      setVariantMap((prev) => ({
        ...prev,
        [activeEntry.id]: variantId,
      }));
    },
    [activeEntry.id]
  );

  const handleImportFiles = useCallback((files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.glb') && !lower.endsWith('.gltf')) {
      setLoadError('Selecione um arquivo .glb ou .gltf exportado do Blender.');
      return;
    }
    const url = URL.createObjectURL(file);
    const id = `ext-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const nextAsset: ExternalGlbAsset = {
      id,
      fileName: file.name,
      url,
    };
    setImportedAssets((prev) => [nextAsset, ...prev]);
    setActiveExternalId(id);
    setActiveClipIndex(0);
    setLoadError(null);
  }, []);

  const handleRemoveExternal = useCallback(
    (id: string) => {
      setImportedAssets((prev) => {
        const target = prev.find((a) => a.id === id);
        if (target) URL.revokeObjectURL(target.url);
        return prev.filter((a) => a.id !== id);
      });
      if (activeExternalId === id) {
        setActiveExternalId(null);
      }
    },
    [activeExternalId]
  );

  const handleMetricsUpdate = useCallback((next: ModelMetrics) => {
    setMetrics(next);
    if (typeof next.defaultClipIndex === 'number') {
      setActiveClipIndex(next.defaultClipIndex);
    }
  }, []);

  const activeTitle = activeExternalAsset
    ? activeExternalAsset.fileName
    : activeEntry.name;

  const activeSubtitle = activeExternalAsset
    ? 'Arquivo externo .GLB / .GLTF'
    : activeEntry.subtitle;

  return (
    <div
      className="flex h-full w-full flex-col bg-[#0b1017] text-slate-100"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingFile(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsDraggingFile(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingFile(false);
        handleImportFiles(e.dataTransfer.files);
      }}
    >
      {/* Hidden File Input for .glb / .gltf uploads */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".glb,.gltf"
        className="hidden"
        onChange={(e) => {
          handleImportFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Top Navigation Bar (3-zone contract) */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-8 border-b border-white/10 bg-[#111720] px-4 sm:px-6">
        {/* Zone 1: Brand Title */}
        <div className="flex items-center gap-3 min-w-0">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigateHome();
            }}
            className="text-base font-bold tracking-tight text-slate-50 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Estúdio de Modelos 3D
          </a>
        </div>

        {/* Zone 2: Category Navigation Links */}
        <nav
          aria-label="Categorias de modelos"
          className="hidden lg:flex items-center gap-5 text-sm font-medium text-slate-400"
        >
          {CATEGORY_OPTIONS.slice(0, 5).map((cat) => {
            const isActive = category === cat.id && !activeExternalAsset;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`cursor-pointer border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'border-amber-400 text-amber-300'
                    : 'border-transparent hover:text-slate-100'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Primary Action & Home Return */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onNavigateHome}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar à Vila
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            Importar .GLB
          </button>
        </div>
      </header>

      {/* Main Workspace Split */}
      <div className="relative flex flex-1 min-h-0 overflow-hidden">
        {/* Left Collapsible Model Selector Sidebar */}
        <aside
          aria-label="Lista de modelos"
          className={`z-20 flex flex-col border-r border-white/10 bg-[#111720] transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            sidebarOpen
              ? 'w-72 sm:w-80 translate-x-0'
              : 'w-0 -translate-x-full overflow-hidden border-r-0'
          } max-md:absolute max-md:inset-y-0 max-md:left-0`}
        >
          {/* Search & Mobile Category Filter */}
          <div className="shrink-0 space-y-3 border-b border-white/10 p-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar modelo..."
                aria-label="Buscar modelo"
                className="w-full rounded-lg border border-white/10 bg-[#0b1017] py-2 pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1 lg:hidden">
              {CATEGORY_OPTIONS.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    category === cat.id
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Scrollable Catalog List */}
          <div className="flex-1 overflow-y-auto p-3 space-y-4">
            {importedAssets.length > 0 && (
              <div>
                <div className="px-2 pb-1.5 text-xs font-semibold text-amber-300">
                  Importados (.GLB / .GLTF)
                </div>
                <div className="space-y-1">
                  {importedAssets.map((asset) => {
                    const isSelected = activeExternalId === asset.id;
                    return (
                      <div
                        key={asset.id}
                        className={`group flex items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors ${
                          isSelected
                            ? 'bg-amber-500/15 text-amber-200 border border-amber-400/40'
                            : 'text-slate-300 hover:bg-white/5 border border-transparent'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setActiveExternalId(asset.id)}
                          className="flex-1 truncate text-left font-medium cursor-pointer"
                        >
                          {asset.fileName}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveExternal(asset.id)}
                          aria-label={`Remover ${asset.fileName}`}
                          className="ml-2 rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between px-2 pb-1.5 text-xs font-medium text-slate-400">
                <span>Modelos da Cena</span>
                <span className="font-mono tabular-nums">
                  {filteredModels.length}
                </span>
              </div>

              {filteredModels.length === 0 ? (
                <p className="px-2 py-4 text-xs text-slate-400">
                  Nenhum modelo encontrado para "{searchQuery}".
                </p>
              ) : (
                <div className="space-y-1">
                  {filteredModels.map((item) => {
                    const isSelected =
                      !activeExternalAsset && selectedModelId === item.id;
                    const catLabel =
                      CATEGORY_OPTIONS.find((c) => c.id === item.category)
                        ?.label ?? item.category;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectBuiltinModel(item.id)}
                        className={`w-full rounded-lg px-3 py-2.5 text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-amber-500/15 text-amber-100 border border-amber-400/40'
                            : 'text-slate-200 hover:bg-white/5 border border-transparent'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-semibold">
                            {item.name}
                          </span>
                          <span className="shrink-0 text-[11px] text-slate-400">
                            {catLabel}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-400">
                          {item.subtitle}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Center 3D Viewport */}
        <main className="relative flex-1 min-w-0 overflow-hidden">
          <ModelViewerCanvas
            ref={viewerRef}
            selectedModelId={selectedModelId}
            selectedVariantId={selectedVariantId}
            externalAsset={activeExternalAsset}
            animMode={animMode}
            animPlaying={animPlaying}
            animSpeed={animSpeed}
            activeClipIndex={activeClipIndex}
            lightingPreset={lightingPreset}
            showGrid={showGrid}
            showAxes={showAxes}
            showBounds={showBounds}
            wireframe={wireframe}
            turntable={turntable}
            onMetricsUpdate={handleMetricsUpdate}
            onError={setLoadError}
          />

          {/* Sidebar Toggle Handle */}
          <button
            type="button"
            onClick={() => setSidebarOpen((o) => !o)}
            aria-label={sidebarOpen ? 'Ocultar lista' : 'Mostrar lista'}
            className="absolute left-3 top-3 z-30 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#111720]/90 text-slate-200 hover:bg-[#1a2230] hover:text-white transition-colors cursor-pointer"
          >
            {sidebarOpen ? (
              <ChevronLeft className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
          </button>

          {/* Active Model Header & Real Geometry Metrics (Top-Right Clean Readout) */}
          <div className="pointer-events-none absolute right-4 top-3 z-10 max-w-xs sm:max-w-sm text-right">
            <h1
              className={`text-lg font-bold tracking-tight ${
                lightingPreset === 'arctic'
                  ? 'text-slate-900'
                  : 'text-slate-50'
              }`}
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {activeTitle}
            </h1>
            <p
              className={`text-xs truncate ${
                lightingPreset === 'arctic'
                  ? 'text-slate-600'
                  : 'text-slate-400'
              }`}
            >
              {activeSubtitle}
            </p>
            <div
              className={`mt-1.5 flex flex-wrap justify-end gap-x-2 text-[11px] font-mono tabular-nums ${
                lightingPreset === 'arctic'
                  ? 'text-slate-700'
                  : 'text-slate-300'
              }`}
            >
              <span>
                {metrics.width.toFixed(2)} × {metrics.height.toFixed(2)} ×{' '}
                {metrics.depth.toFixed(2)} m
              </span>
              <span aria-hidden="true">·</span>
              <span>{metrics.triangleCount.toLocaleString('pt-BR')} tris</span>
              <span aria-hidden="true">·</span>
              <span>{metrics.meshCount} malhas</span>
            </div>
          </div>

          {/* Error Banner if GLB fails */}
          {loadError && (
            <div className="absolute left-1/2 top-16 z-30 -translate-x-1/2 rounded-lg border border-rose-500/40 bg-rose-950/90 px-4 py-2 text-xs text-rose-100">
              {loadError}
            </div>
          )}

          {/* Drag-and-Drop Overlay */}
          {isDraggingFile && (
            <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center border-2 border-dashed border-amber-400 bg-[#0b1017]/80">
              <div className="rounded-xl bg-[#111720] px-6 py-4 text-center border border-white/10">
                <p className="text-sm font-semibold text-amber-300">
                  Solte seu arquivo .GLB ou .GLTF aqui para testar
                </p>
              </div>
            </div>
          )}

          {/* Collapsible Bottom Control Dock */}
          <div className="pointer-events-none fixed bottom-4 left-0 right-0 z-20 flex flex-col items-center px-3 md:left-[inherit] md:right-0">
            <div className="pointer-events-auto flex w-full max-w-[920px] flex-col items-center">
              <button
                type="button"
                onClick={() => setDockCollapsed((c) => !c)}
                className="mb-1.5 inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 border-white/10 bg-[#111720]/95 px-3 py-1 text-[11px] font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                {dockCollapsed ? (
                  <>
                    <ChevronUp className="h-3.5 w-3.5" />
                    Mostrar Controles
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3.5 w-3.5" />
                    Ocultar Controles
                  </>
                )}
              </button>

              {!dockCollapsed && (
                <div className="w-full rounded-xl border border-white/10 bg-[#111720]/95 p-3 shadow-2xl space-y-2.5">
                  {/* Row 1: Variants & Animations */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                    {/* Variants (if built-in model has variants) */}
                    {!activeExternalAsset && activeEntry.variants ? (
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="mr-1.5 text-xs font-medium text-slate-400">
                          Variante:
                        </span>
                        {activeEntry.variants.map((v) => (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => handleSelectVariant(v.id)}
                            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                              selectedVariantId === v.id
                                ? 'bg-amber-500 text-slate-950'
                                : 'bg-white/5 text-slate-300 hover:bg-white/10'
                            }`}
                          >
                            {v.label}
                          </button>
                        ))}
                      </div>
                    ) : metrics.clipNames.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="mr-1.5 text-xs font-medium text-slate-400">
                          Clipes GLB:
                        </span>
                        {metrics.clipNames.map((clipName, idx) => (
                          <button
                            key={`${clipName}-${idx}`}
                            type="button"
                            onClick={() => {
                              setActiveClipIndex(idx);
                              setAnimPlaying(true);
                            }}
                            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                              activeClipIndex === idx
                                ? 'bg-amber-500 text-slate-950'
                                : 'bg-white/5 text-slate-300 hover:bg-white/10'
                            }`}
                          >
                            {formatGlbClipLabel(clipName)}
                          </button>
                        ))}
                      </div>
                    ) : activeEntry.supportsAnimationModes ? (
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="mr-1.5 text-xs font-medium text-slate-400">
                          Animação:
                        </span>
                        {ANIM_MODE_OPTIONS.map((mode) => (
                          <button
                            key={mode.id}
                            type="button"
                            onClick={() => {
                              setAnimMode(mode.id);
                              setAnimPlaying(true);
                            }}
                            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                              animMode === mode.id
                                ? 'bg-amber-500 text-slate-950'
                                : 'bg-white/5 text-slate-300 hover:bg-white/10'
                            }`}
                          >
                            {mode.label}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">
                        Inspeção 360° em tempo real
                      </span>
                    )}

                    {/* Playback Controls */}
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setAnimPlaying((p) => !p)}
                        aria-label={
                          animPlaying ? 'Pausar animação' : 'Reproduzir animação'
                        }
                        className="inline-flex h-8 items-center gap-1.5 rounded-md bg-white/5 px-2.5 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        {animPlaying ? (
                          <Pause className="h-3.5 w-3.5" />
                        ) : (
                          <Play className="h-3.5 w-3.5" />
                        )}
                        {animPlaying ? 'Pausar' : 'Tocar'}
                      </button>

                      <div className="flex items-center rounded-md bg-white/5 p-0.5">
                        {SPEED_OPTIONS.map((spd) => (
                          <button
                            key={spd}
                            type="button"
                            onClick={() => setAnimSpeed(spd)}
                            className={`rounded px-2 py-1 font-mono text-[11px] tabular-nums transition-colors cursor-pointer ${
                              animSpeed === spd
                                ? 'bg-amber-500 text-slate-950 font-semibold'
                                : 'text-slate-300 hover:text-white'
                            }`}
                          >
                            {spd}x
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Row 2: Animation Presets (if variants also occupied Row 1) + Viewport Tools */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {!activeExternalAsset &&
                        activeEntry.variants &&
                        metrics.clipNames.length > 0 && (
                          <div className="mr-2 flex flex-wrap items-center gap-1 rounded-md bg-[#0b1017] p-0.5">
                            {metrics.clipNames.map((clipName, idx) => (
                              <button
                                key={`${clipName}-${idx}`}
                                type="button"
                                onClick={() => {
                                  setActiveClipIndex(idx);
                                  setAnimPlaying(true);
                                }}
                                className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                                  activeClipIndex === idx
                                    ? 'bg-amber-500 text-slate-950'
                                    : 'text-slate-300 hover:text-white'
                                }`}
                              >
                                {formatGlbClipLabel(clipName)}
                              </button>
                            ))}
                          </div>
                        )}

                      {!activeExternalAsset &&
                        activeEntry.variants &&
                        activeEntry.supportsAnimationModes && (
                          <div className="mr-2 flex items-center gap-1 rounded-md bg-[#0b1017] p-0.5">
                            {ANIM_MODE_OPTIONS.map((mode) => (
                              <button
                                key={mode.id}
                                type="button"
                                onClick={() => {
                                  setAnimMode(mode.id);
                                  setAnimPlaying(true);
                                }}
                                className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                                  animMode === mode.id
                                    ? 'bg-amber-500 text-slate-950'
                                    : 'text-slate-300 hover:text-white'
                                }`}
                              >
                                {mode.label}
                              </button>
                            ))}
                          </div>
                        )}

                      <button
                        type="button"
                        onClick={() => setShowGrid((v) => !v)}
                        className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                          showGrid
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-white/5 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        <Grid3x3 className="h-3.5 w-3.5" />
                        Grade
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowAxes((v) => !v)}
                        className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                          showAxes
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-white/5 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        <Move3d className="h-3.5 w-3.5" />
                        Eixos
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowBounds((v) => !v)}
                        className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                          showBounds
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-white/5 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        <Box className="h-3.5 w-3.5" />
                        Limites
                      </button>

                      <button
                        type="button"
                        onClick={() => setWireframe((v) => !v)}
                        className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                          wireframe
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-white/5 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        Malha
                      </button>

                      <button
                        type="button"
                        onClick={() => setTurntable((v) => !v)}
                        className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                          turntable
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-white/5 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        Girar 360°
                      </button>
                    </div>

                    {/* Lighting & Camera Actions */}
                    <div className="flex items-center gap-1.5">
                      <div className="flex items-center rounded-md bg-[#0b1017] p-0.5">
                        <button
                          type="button"
                          onClick={() => setLightingPreset('studio')}
                          className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                            lightingPreset === 'studio'
                              ? 'bg-white/15 text-white'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          <Sparkles className="h-3 w-3" />
                          Estúdio
                        </button>
                        <button
                          type="button"
                          onClick={() => setLightingPreset('night')}
                          className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                            lightingPreset === 'night'
                              ? 'bg-white/15 text-white'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          <Moon className="h-3 w-3" />
                          Noite
                        </button>
                        <button
                          type="button"
                          onClick={() => setLightingPreset('arctic')}
                          className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                            lightingPreset === 'arctic'
                              ? 'bg-white/15 text-white'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          <Sun className="h-3 w-3" />
                          Dia
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => viewerRef.current?.resetCamera()}
                        title="Enquadrar câmera (R)"
                        className="inline-flex h-8 items-center gap-1.5 rounded-md bg-white/5 px-2.5 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Câmera
                      </button>

                      <button
                        type="button"
                        onClick={() => viewerRef.current?.captureScreenshot()}
                        title="Salvar imagem PNG"
                        className="inline-flex h-8 items-center gap-1.5 rounded-md bg-white/5 px-2.5 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        <Camera className="h-3.5 w-3.5" />
                        PNG
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
