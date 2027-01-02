import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import {
  Box,
  Download,
  Upload,
  Share2,
  Printer,
  GitBranch,
  BookOpen,
  BookMarked,
  BookText,
  Check,
} from 'lucide-react';
import { version as LATEST_VERSION } from '../package.json';
import { useAppUiStore } from './store/useAppUiStore';
import { ChunkErrorBoundary } from './components/ChunkErrorBoundary';
import {
  buildActiveShareUrl,
  exportActiveElementJson,
  importElementJsonPayload,
} from './utils/elementTransfer';
import { UI_STRINGS } from './i18n/translations';
import type { ActiveElement, BeamInputs } from './types/structural';

const loadBeamWorkspace = () =>
  import('./components/BeamWorkspace').then((m) => ({ default: m.BeamWorkspace }));
const loadColumnWorkspace = () =>
  import('./components/ColumnWorkspace').then((m) => ({ default: m.ColumnWorkspace }));
const loadSlabWorkspace = () =>
  import('./components/SlabWorkspace').then((m) => ({ default: m.SlabWorkspace }));
const loadWallWorkspace = () =>
  import('./components/WallWorkspace').then((m) => ({ default: m.WallWorkspace }));
const loadStairWorkspace = () =>
  import('./components/StairWorkspace').then((m) => ({ default: m.StairWorkspace }));
const loadPadFootingWorkspace = () =>
  import('./components/PadFootingWorkspace').then((m) => ({ default: m.PadFootingWorkspace }));
const loadPileCapWorkspace = () =>
  import('./components/PileCapWorkspace').then((m) => ({ default: m.PileCapWorkspace }));
const loadProjectWorkspace = () =>
  import('./components/ProjectWorkspace').then((m) => ({ default: m.ProjectWorkspace }));

const BeamWorkspace = lazy(loadBeamWorkspace);
const ColumnWorkspace = lazy(loadColumnWorkspace);
const SlabWorkspace = lazy(loadSlabWorkspace);
const WallWorkspace = lazy(loadWallWorkspace);
const StairWorkspace = lazy(loadStairWorkspace);
const PadFootingWorkspace = lazy(loadPadFootingWorkspace);
const PileCapWorkspace = lazy(loadPileCapWorkspace);
const ProjectWorkspace = lazy(loadProjectWorkspace);

const ChangelogModal = lazy(() =>
  import('./components/ChangelogModal').then((m) => ({ default: m.ChangelogModal }))
);
const WorkedExamplesModal = lazy(() =>
  import('./components/WorkedExamplesModal').then((m) => ({ default: m.WorkedExamplesModal }))
);
const ActiveExampleBannerHost = lazy(() =>
  import('./components/ActiveExampleBannerHost').then((m) => ({ default: m.ActiveExampleBannerHost }))
);
const OnlineTextbookReader = lazy(() =>
  import('./components/OnlineTextbookReader').then((m) => ({ default: m.OnlineTextbookReader }))
);

const PRELOADERS: Record<ActiveElement, () => Promise<unknown>> = {
  beam: loadBeamWorkspace,
  column: loadColumnWorkspace,
  slab: loadSlabWorkspace,
  wall: loadWallWorkspace,
  staircase: loadStairWorkspace,
  'pad-footing': loadPadFootingWorkspace,
  'pile-cap': loadPileCapWorkspace,
  project: loadProjectWorkspace,
};

const GIT_SHA = typeof __GIT_SHA__ !== 'undefined' ? __GIT_SHA__ : 'local';
const MANUAL_PDF_FILENAME = `HKStructViz-User-Manual-v${LATEST_VERSION}.pdf`;
const MANUAL_PDF_URL = `${import.meta.env.BASE_URL}${MANUAL_PDF_FILENAME}`;

function WorkspaceLoadingFallback() {
  return (
    <div className="flex flex-1 items-center justify-center p-10 text-xs text-slate-400">
      正在載入構件工作區模組 · Loading structural workspace module...
    </div>
  );
}

export function App() {
  const { lang, activeElement, changelogOpen, setActiveElement, setChangelogOpen } = useAppUiStore();
  const [examplesModalOpen, setExamplesModalOpen] = useState(false);
  const [textbookOpen, setTextbookOpen] = useState(false);
  // The optional library host subscribes to all elements. Mount it only after
  // a real catalog example has matched, or when the user opens the library.
  const [exampleSystemActive, setExampleSystemActive] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const t = UI_STRINGS[lang];

  // Deep-link ?manual=1 or #textbook opens the Online Textbook Reader
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('manual') === '1' || window.location.hash === '#textbook') {
      setTextbookOpen(true);
    }
  }, []);

  // Deep-link ?example=BM1..PC5 (loaded lazily only when query parameter is present)
  useEffect(() => {
    if (typeof window === 'undefined' || window.location.hash.startsWith('#state=')) return;
    const param = new URLSearchParams(window.location.search).get('example');
    if (!param || !/^[a-z]{2}\d+$/i.test(param.trim())) return;
    let cancelled = false;
    void (async () => {
      const [{ findWorkedExampleById }, { useWorkedExampleStore }] = await Promise.all([
        import('./data/workedExamples'),
        import('./store/useWorkedExampleStore'),
      ]);
      if (cancelled) return;
      const matched = findWorkedExampleById(param);
      if (matched) {
        useWorkedExampleStore.getState().loadExampleById(matched.id);
        setExampleSystemActive(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleOpenExamples = () => {
    setExampleSystemActive(true);
    setExamplesModalOpen(true);
  };

  const handleLoadWorkedExampleFromTextbook = (exampleId: string) => {
    setExampleSystemActive(true);
    void (async () => {
      const { useWorkedExampleStore } = await import('./store/useWorkedExampleStore');
      useWorkedExampleStore.getState().loadExampleById(exampleId);
    })();
  };

  const handleLoadContinuousTBeamCase = (inputs: BeamInputs) => {
    void (async () => {
      const { useBeamStore } = await import('./store/useBeamStore');
      useBeamStore.getState().setInputs(inputs, null);
      setActiveElement('beam');
    })();
  };

  const handleExportJson = async () => {
    try {
      await exportActiveElementJson(activeElement, LATEST_VERSION);
    } catch {
      alert(t.importError);
    }
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Record<string, unknown>;
        const ok = await importElementJsonPayload(parsed, setActiveElement);
        if (!ok) alert(t.importError);
      } catch {
        alert(t.importError);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleShareUrl = async () => {
    try {
      const url = await buildActiveShareUrl(activeElement);
      try {
        await navigator.clipboard.writeText(url);
        setCopiedUrl(true);
        setTimeout(() => setCopiedUrl(false), 2000);
      } catch {
        window.prompt(t.sharePrompt, url);
      }
    } catch {
      alert(t.importError);
    }
  };

  const elementTabs: { id: ActiveElement; label: string }[] = [
    { id: 'beam', label: t.navBeam },
    { id: 'column', label: t.navColumn },
    { id: 'slab', label: t.navSlab },
    { id: 'wall', label: t.navWall },
    { id: 'staircase', label: t.navStaircase },
    { id: 'pad-footing', label: t.navPadFooting },
    { id: 'pile-cap', label: t.navPileCap },
    { id: 'project', label: t.navProject },
  ];

  return (
    <div className="relative min-h-screen lg:h-screen lg:overflow-hidden print:h-auto print:overflow-visible print:bg-white print:text-slate-900 flex flex-col bg-slate-950 text-slate-100">
      {/* Top Header Bar (hidden on print) */}
      <header
        data-testid="app-sticky-header"
        className="print:hidden sticky top-0 z-30 border-b border-slate-800 bg-slate-950/95 backdrop-blur px-2.5 py-1.5 lg:px-3 lg:py-2 flex flex-col gap-1 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between lg:gap-2"
      >
        <div className="flex items-center justify-between gap-2 min-w-0 lg:contents">
          <div className="flex items-center gap-2 shrink-0">
            <div className="h-7 w-7 lg:h-8 lg:w-8 rounded-lg bg-gradient-to-br from-sky-500 to-blue-700 flex items-center justify-center shadow shrink-0">
              <Box className="h-4 w-4 lg:h-4.5 lg:w-4.5 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-bold tracking-tight text-white leading-tight">
                HKStructViz
              </h1>
              <p className="hidden lg:block text-[10px] text-slate-400">{t.appSubtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0 lg:order-3 lg:flex-wrap lg:overflow-visible">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.hkstruct.json"
              onChange={handleImportJson}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900 px-2.5 min-h-[44px] lg:min-h-0 lg:py-1 text-xs text-slate-300 hover:border-slate-700 hover:text-white"
            >
              <Upload className="h-3.5 w-3.5" /> {t.btnImport}
            </button>
            <button
              type="button"
              onClick={() => void handleExportJson()}
              className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900 px-2.5 min-h-[44px] lg:min-h-0 lg:py-1 text-xs text-slate-300 hover:border-slate-700 hover:text-white"
            >
              <Download className="h-3.5 w-3.5" /> {t.btnExport}
            </button>
            <button
              type="button"
              onClick={() => void handleShareUrl()}
              className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900 px-2.5 min-h-[44px] lg:min-h-0 lg:py-1 text-xs text-slate-300 hover:border-slate-700 hover:text-white"
            >
              {copiedUrl ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" /> {t.btnCopied}
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" /> {t.btnShare}
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900 px-2.5 min-h-[44px] lg:min-h-0 lg:py-1 text-xs text-slate-300 hover:border-slate-700 hover:text-white"
            >
              <Printer className="h-3.5 w-3.5" /> {t.btnPrint}
            </button>

            <button
              type="button"
              data-testid="open-worked-examples"
              onClick={handleOpenExamples}
              className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-md border border-sky-500/40 bg-sky-500/15 px-2.5 min-h-[44px] lg:min-h-0 lg:py-1 text-xs font-semibold text-sky-300 hover:bg-sky-500/25 hover:text-sky-100 transition-colors"
            >
              <BookMarked className="h-3.5 w-3.5" /> 算例庫 Examples
            </button>

            <button
              type="button"
              data-testid="open-online-textbook"
              onClick={() => setTextbookOpen(true)}
              title="線上閱讀專業工程教科書（預設紙本淺色模式，可一鍵載入算例） / Open Online Engineering Textbook"
              className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-md border border-amber-500/45 bg-amber-500/15 px-2.5 min-h-[44px] lg:min-h-0 lg:py-1 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 hover:text-amber-100 transition-colors"
            >
              <BookText className="h-3.5 w-3.5" /> 線上教科書 Textbook
            </button>

            <a
              href={MANUAL_PDF_URL}
              download={MANUAL_PDF_FILENAME}
              target="_blank"
              rel="noreferrer"
              data-testid="download-user-manual"
              title="下載香港結構工程師完整使用說明書 PDF / Download HKStructViz User Manual (PDF)"
              className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2.5 min-h-[44px] lg:min-h-0 lg:py-1 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 hover:text-emerald-200 transition-colors"
            >
              <BookOpen className="h-3.5 w-3.5" /> {t.btnManual}
            </a>

            <button
              type="button"
              onClick={() => setChangelogOpen(true)}
              className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-md border border-violet-500/40 bg-violet-500/15 px-2.5 min-h-[44px] lg:min-h-0 lg:py-1 text-xs font-mono font-semibold text-violet-300 hover:bg-violet-500/25 transition-colors"
            >
              <GitBranch className="h-3.5 w-3.5" />
              v{LATEST_VERSION}
              <span className="hidden sm:inline text-[10px] text-violet-400">· {t.btnChangelog}</span>
            </button>
          </div>
        </div>

        <nav
          aria-label="構件 / Elements"
          className="flex max-w-full flex-nowrap overflow-x-auto no-scrollbar items-center gap-1 lg:order-2 lg:flex-wrap lg:overflow-visible lg:pl-2 lg:border-l lg:border-slate-800"
        >
          {elementTabs.map((tab) => {
            const isSelected = tab.id === activeElement;
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={isSelected ? 'page' : undefined}
                onMouseEnter={() => {
                  void PRELOADERS[tab.id]();
                }}
                onClick={() => setActiveElement(tab.id)}
                className={`shrink-0 whitespace-nowrap rounded-md px-2.5 min-h-[44px] lg:min-h-0 lg:py-1 text-xs font-semibold border transition-colors ${
                  isSelected
                    ? 'bg-sky-500/20 text-sky-300 border-sky-500/50 shadow-sm'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </header>

      {exampleSystemActive && (
        <Suspense fallback={null}>
          <ActiveExampleBannerHost
            activeElement={activeElement}
            appVersion={LATEST_VERSION}
            gitSha={GIT_SHA}
            onOpenLibrary={handleOpenExamples}
          />
        </Suspense>
      )}

      <ChunkErrorBoundary resetKey={activeElement}>
        <Suspense fallback={<WorkspaceLoadingFallback />}>
          {activeElement === 'project' ? (
            <ProjectWorkspace
              version={LATEST_VERSION}
              sha={GIT_SHA}
              onSendSlabToSlab={(slab) => {
                void (async () => {
                  const { useSlabStore } = await import('./store/useSlabStore');
                  const cur = useSlabStore.getState().inputs;
                  const selfWeight = (cur.thicknessMm / 1000) * 24.5;
                  const sdlVal = slab.includesSelfWeight ? Math.max(0, slab.gkTotalKPa - selfWeight) : slab.gkTotalKPa;
                  useSlabStore.getState().setInputs({
                    ...cur,
                    lxM: slab.spanShortM,
                    lyM: slab.lengthLongM,
                    gkFinishesKPa: Number(sdlVal.toFixed(2)),
                    qkImposedKPa: Number(slab.qkKPa.toFixed(2)),
                    includeSelfWeight: slab.includesSelfWeight,
                  });
                  setActiveElement('slab');
                })();
              }}
              onSendBeamToBeam={(beam, beamSum) => {
                void (async () => {
                  const { useBeamStore } = await import('./store/useBeamStore');
                  const cur = useBeamStore.getState().inputs;
                  useBeamStore.getState().setInputs({
                    ...cur,
                    spanM: beam.spanM,
                    widthMm: beam.widthMm,
                    depthMm: beam.depthMm,
                    gkExtra: Number(beamSum.totalGkLineKNm.toFixed(2)),
                    qk: Number(beamSum.totalQkLineKNm.toFixed(2)),
                    includeSelfWeight: false,
                  });
                  setActiveElement('beam');
                })();
              }}
              onSendColumnToColumn={(colId, multiCol) => {
                void (async () => {
                  const { useColumnStore } = await import('./store/useColumnStore');
                  const cur = useColumnStore.getState().inputs;
                  const updatedCases = cur.loadCases.map((lc, idx) =>
                    idx === 0
                      ? {
                          ...lc,
                          name: `${colId} Project 1.4G+1.6Q`,
                          N: Number(multiCol.nUlsGravityKN.toFixed(1)),
                          Mx: Number(Math.max(15, multiCol.windBaseMomentKNm * 0.2).toFixed(1)),
                        }
                      : idx === 1
                      ? {
                          ...lc,
                          name: `${colId} Project 1.2(G+Q+W)`,
                          N: Number(multiCol.nUlsCombinedKN.toFixed(1)),
                          Mx: Number((1.2 * multiCol.windBaseMomentKNm).toFixed(1)),
                        }
                      : lc
                  );
                  useColumnStore.getState().setInputs({
                    ...cur,
                    loadCases: updatedCases,
                  });
                  setActiveElement('column');
                })();
              }}
              onSendColumnToPadFooting={(colId, evalResult, multiCol) => {
                void (async () => {
                  const colSum = evalResult.columnSummaries[colId];
                  const slsN = multiCol?.nSlsGravityKN ?? colSum?.caseTotals.find((c) => c.caseId === 'SLS1')?.totalDownKN;
                  const ulsN = multiCol?.nUlsGravityKN ?? colSum?.caseTotals.find((c) => c.caseId === 'ULS1')?.totalDownKN;
                  if (slsN && ulsN) {
                    const { usePadFootingStore } = await import('./store/usePadFootingStore');
                    const cur = usePadFootingStore.getState().inputs;
                    usePadFootingStore.getState().setInputs({
                      ...cur,
                      nSlsKN: Number(slsN.toFixed(2)),
                      nUlsKN: Number(ulsN.toFixed(2)),
                      mxSlsKNm: Number((multiCol?.windBaseMomentKNm ?? 0).toFixed(2)),
                      mySlsKNm: 0,
                      mxUlsKNm: Number((1.4 * (multiCol?.windBaseMomentKNm ?? 0)).toFixed(2)),
                      myUlsKNm: 0,
                      hxSlsKN: Number((multiCol?.windBaseShearKN ?? 0).toFixed(2)),
                      hySlsKN: 0,
                      enableStabilityChecks: (multiCol?.windBaseShearKN ?? 0) > 0,
                      importedFromNode: `${colId} (${colSum.tracePaths.join('; ')})`,
                    });
                    setActiveElement('pad-footing');
                  }
                })();
              }}
              onSendColumnToPileCap={(colId, evalResult, multiCol) => {
                void (async () => {
                  const colSum = evalResult.columnSummaries[colId];
                  const gkKN = multiCol?.gkTotalKN ?? colSum?.transferredGkKN;
                  const qkKN = multiCol?.qkReducedKN ?? colSum?.transferredQkKN;
                  if (typeof gkKN === 'number' && typeof qkKN === 'number' && Number.isFinite(gkKN) && Number.isFinite(qkKN)) {
                    const { usePileCapStore } = await import('./store/usePileCapStore');
                    const cur = usePileCapStore.getState().inputs;
                    usePileCapStore.getState().setInputs({
                      ...cur,
                      gkKN: Number(gkKN.toFixed(2)),
                      qkKN: Number(qkKN.toFixed(2)),
                      mxSlsKNm: Number((multiCol?.mxSlsWindKNm ?? 0).toFixed(2)),
                      mySlsKNm: 0,
                      mxUlsKNm: Number((multiCol?.mxUlsWindKNm ?? 0).toFixed(2)),
                      myUlsKNm: 0,
                      importedFromNode: `${colId} (${colSum.tracePaths.join('; ')})`,
                    });
                    setActiveElement('pile-cap');
                  }
                })();
              }}
            />
          ) : activeElement === 'pile-cap' ? (
            <PileCapWorkspace version={LATEST_VERSION} sha={GIT_SHA} />
          ) : activeElement === 'pad-footing' ? (
            <PadFootingWorkspace version={LATEST_VERSION} sha={GIT_SHA} />
          ) : activeElement === 'staircase' ? (
            <StairWorkspace version={LATEST_VERSION} sha={GIT_SHA} />
          ) : activeElement === 'wall' ? (
            <WallWorkspace version={LATEST_VERSION} sha={GIT_SHA} />
          ) : activeElement === 'column' ? (
            <ColumnWorkspace lang={lang} version={LATEST_VERSION} sha={GIT_SHA} />
          ) : activeElement === 'slab' ? (
            <SlabWorkspace lang={lang} version={LATEST_VERSION} sha={GIT_SHA} />
          ) : (
            <BeamWorkspace lang={lang} version={LATEST_VERSION} sha={GIT_SHA} />
          )}
        </Suspense>
      </ChunkErrorBoundary>

      {changelogOpen && (
        <Suspense fallback={null}>
          <ChangelogModal
            lang={lang}
            open={changelogOpen}
            onClose={() => setChangelogOpen(false)}
            gitSha={GIT_SHA}
          />
        </Suspense>
      )}

      {examplesModalOpen && (
        <Suspense fallback={null}>
          <WorkedExamplesModal
            open={examplesModalOpen}
            activeElement={activeElement}
            onClose={() => setExamplesModalOpen(false)}
            onExportCurrentCopy={() => void handleExportJson()}
          />
        </Suspense>
      )}

      {textbookOpen && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 text-xs text-slate-200">
              正在載入線上工程教科書 · Loading Online Engineering Textbook...
            </div>
          }
        >
          <OnlineTextbookReader
            open={textbookOpen}
            version={LATEST_VERSION}
            manualPdfUrl={MANUAL_PDF_URL}
            manualPdfFilename={MANUAL_PDF_FILENAME}
            onClose={() => setTextbookOpen(false)}
            onLoadWorkedExample={handleLoadWorkedExampleFromTextbook}
            onLoadContinuousTBeamCase={handleLoadContinuousTBeamCase}
          />
        </Suspense>
      )}
    </div>
  );
}

export default App;
