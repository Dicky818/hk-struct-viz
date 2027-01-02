import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Lightbulb,
  Menu,
  Moon,
  PlayCircle,
  Scale,
  Search,
  Sun,
  X,
} from 'lucide-react';
import textbookRaw from '../data/textbookData.json';
import snapshotRaw from '../data/workedExamples.snapshot.json';
import changelogRaw from '../data/changelog.json';
import type { BeamInputs } from '../types/structural';
import type { TextbookCallout, TextbookChapter, TextbookData } from '../data/textbookTypes';
import { MathBlock } from './MathBlock';
import { TextbookDiagram } from './TextbookDiagrams';

const TEXTBOOK = textbookRaw as unknown as TextbookData;
const SNAPSHOT = snapshotRaw as unknown as {
  solverVersion: string;
  count: number;
  examples: Array<{
    id: string;
    element: string;
    titleZh: string;
    titleEn: string;
    badge: string;
    copClause: string;
    notesZh?: string;
    notesEn?: string;
    solverOutputs: Record<string, unknown>;
    independentRef?: { formula?: string; source?: string };
  }>;
};
const CHANGELOG = changelogRaw as Array<{
  version: string;
  releaseDate: string;
  summary: string;
}>;

type ViewTarget =
  | { kind: 'chapter'; id: string }
  | { kind: 'appendix-a' }
  | { kind: 'appendix-b' }
  | { kind: 'appendix-c' };

export interface OnlineTextbookReaderProps {
  open: boolean;
  version: string;
  manualPdfUrl: string;
  manualPdfFilename: string;
  onClose: () => void;
  onLoadWorkedExample: (exampleId: string) => void;
  onLoadContinuousTBeamCase: (inputs: BeamInputs) => void;
}

function summarizeSnapshotOutputs(ex: (typeof SNAPSHOT.examples)[number]): { label: string; value: string }[] {
  const o = ex.solverOutputs;
  const fmt = (v: unknown, digits = 2, suffix = '') =>
    typeof v === 'number' && Number.isFinite(v) ? `${v.toFixed(digits)}${suffix}` : v != null ? String(v) : '—';

  switch (ex.element) {
    case 'beam':
      return [
        { label: 'M_gov', value: fmt(o.governingMoment_kNm, 1, ' kNm') },
        { label: 'Mu,cap', value: fmt(o.Mu_cap_kNm, 1, ' kNm') },
        { label: 'As,req / prov', value: `${fmt(o.As_req_mm2, 0)} / ${fmt(o.As_prov_mm2, 0)} mm²` },
        { label: 'Links / Status', value: `${fmt(o.linkLabel, 0)} · ${fmt(o.overallStatus, 0)}` },
      ];
    case 'column':
      return [
        { label: 'Type / le/h', value: `${fmt(o.columnType, 0)} (${fmt(o.lexOverH, 1)})` },
        { label: 'Design Mx', value: fmt(o.Mx_design_kNm, 1, ' kNm') },
        { label: 'N–M Util', value: fmt(o.utilization, 3) },
        { label: 'Status', value: fmt(o.overallStatus, 0) },
      ];
    case 'slab':
      return [
        { label: 'M_sx', value: fmt(o.Msx_kNm, 2, ' kNm/m') },
        { label: 'As,req / prov', value: `${fmt(o.Asx_req_mm2m, 0)} / ${fmt(o.Asx_prov_mm2m, 0)} mm²/m` },
        { label: 'L/d', value: `${fmt(o.actualLD, 1)} / ${fmt(o.allowableLD, 1)}` },
        { label: 'Status', value: fmt(o.overallStatus, 0) },
      ];
    case 'wall':
      return [
        { label: 'L/t', value: fmt(o.lengthThicknessRatio, 1) },
        { label: '|M|max', value: fmt(o.maxAbsMomentKNm, 1, ' kNm') },
        { label: 'As,v / ρv', value: `${fmt(o.barProvidedMm2PerM, 0)} mm²/m (${fmt(o.barRhoPct, 2)}%)` },
        { label: 'Status', value: fmt(o.capacityStatus ?? o.barLocalStatus, 0) },
      ];
    case 'staircase':
      return [
        { label: 'Span L', value: fmt(o.spanM, 2, ' m') },
        { label: 'M_max', value: fmt(o.maxMoment_kNm, 2, ' kNm/m') },
        { label: 'As,req / prov', value: `${fmt(o.As_req_mm2m, 0)} / ${fmt(o.As_prov_mm2m, 0)} mm²/m` },
        { label: 'Status', value: fmt(o.flexureStatus, 0) },
      ];
    case 'pad-footing':
      return [
        { label: 'SLS Bearing', value: `${fmt(o.slsMaxKPa, 1)} kPa (${fmt(o.slsBearingVerdict, 0)})` },
        { label: 'Flex X / Y', value: `${fmt(o.flexureX_Verdict, 0)} / ${fmt(o.flexureY_Verdict, 0)}` },
        { label: '1.0d Shear', value: fmt(o.oneWayX_Verdict, 0) },
        { label: '1.5d Punch', value: fmt(o.punching_Verdict, 0) },
      ];
    case 'pile-cap':
      return [
        { label: 'P_sls,max', value: fmt(o.pSlsMaxKN, 1, ' kN') },
        { label: 'Truss T_x', value: fmt(o.tensionPerChordXKN, 1, ' kN') },
        { label: '0.2φ v/vc', value: `${fmt(o.vAppliedXMPa, 2)} / ${fmt(o.vcEffXMPa, 2)} MPa` },
        { label: 'Verdict', value: fmt(o.overallVerdict, 0) },
      ];
    default:
      return [{ label: 'Status', value: fmt(o.overallStatus, 0) }];
  }
}

export function OnlineTextbookReader({
  open,
  version,
  manualPdfUrl,
  manualPdfFilename,
  onClose,
  onLoadWorkedExample,
  onLoadContinuousTBeamCase,
}: OnlineTextbookReaderProps) {
  // Default to Paper Light mode per user preference for long engineering reading
  const [paperMode, setPaperMode] = useState(true);
  const [fontScale, setFontScale] = useState<'sm' | 'md' | 'lg'>('md');
  const [mobileTocOpen, setMobileTocOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [target, setTarget] = useState<ViewTarget>({ kind: 'chapter', id: TEXTBOOK.chapters[0].id });
  const [bdCatFilter, setBdCatFilter] = useState<string>('ALL');
  const [rebarTab, setRebarTab] = useState<'bars' | 'spacing' | 'links'>('bars');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const navOrder: { target: ViewTarget; label: string }[] = useMemo(
    () => [
      ...TEXTBOOK.chapters.map((ch) => ({
        target: { kind: 'chapter' as const, id: ch.id },
        label: `Ch.${ch.number} ${ch.titleZh}`,
      })),
      { target: { kind: 'appendix-a' }, label: '附錄 A：屋宇署 39 本守則與 CEDD Geoguides 1–7' },
      { target: { kind: 'appendix-b' }, label: '附錄 B：標準鋼筋截面積與箍筋 Asv/sv 查表' },
      { target: { kind: 'appendix-c' }, label: '附錄 C：6 大工程合理性手算核對法則與版本演進' },
    ],
    []
  );

  const currentNavIdx = navOrder.findIndex((item) => {
    if (item.target.kind !== target.kind) return false;
    if (item.target.kind === 'chapter' && target.kind === 'chapter') return item.target.id === target.id;
    return true;
  });

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    const chapters = TEXTBOOK.chapters.filter((ch) => {
      const hay = [
        ch.titleZh,
        ch.titleEn,
        ch.subtitleZh,
        ...ch.keyClauses.map((c) => `${c.code} ${c.clause} ${c.descZh}`),
        ...ch.sections.flatMap((s) => [s.headingZh, s.headingEn, ...s.paragraphsZh, ...s.paragraphsEn]),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
    const examples = SNAPSHOT.examples.filter((ex) =>
      `${ex.id} ${ex.titleZh} ${ex.titleEn} ${ex.copClause} ${ex.badge}`.toLowerCase().includes(q)
    );
    const codes = TEXTBOOK.bdCodesCatalogue.filter((c) =>
      `${c.no} ${c.title} ${c.edition} ${c.codeId} ${c.scopeZh} ${c.categoryZh}`.toLowerCase().includes(q)
    );
    return { chapters, examples, codes };
  }, [query]);

  if (!open) return null;

  const activeChapter: TextbookChapter | undefined =
    target.kind === 'chapter' ? TEXTBOOK.chapters.find((c) => c.id === target.id) : undefined;

  const proseSizeClass =
    fontScale === 'sm' ? 'text-[13.5px]' : fontScale === 'lg' ? 'text-[16.5px]' : 'text-[15px]';

  // Theme tokens: Warm Academic Paper Light (default) vs Dark Slate
  const th = paperMode
    ? {
        backdrop: 'bg-slate-900/65',
        shell: 'bg-[#faf8f4] text-[#1c2430] border-[#d6d0c4]',
        header: 'bg-[#f4f0e8] border-[#dcd5c7] text-[#1c2430]',
        sidebar: 'bg-[#f5f1e9] border-[#dfd8ca] text-[#334155]',
        tocActive: 'bg-[#1a4b84] text-white font-semibold shadow-sm',
        tocIdle: 'text-[#334155] hover:bg-[#e9e3d7]',
        card: 'bg-white border-[#dcd5c7] shadow-xs',
        subCard: 'bg-[#f7f4ee] border-[#e2dccf]',
        heading: 'text-[#1a4b84]',
        muted: 'text-[#526071]',
        eqBox: 'bg-[#f7f9fc] border-[#c7d7eb] text-[#0f172a]',
        tableHead: 'bg-[#eef3f9] text-[#1a4b84] border-[#cbd5e1]',
        tableCell: 'border-[#e2e8f0] text-[#1e293b]',
        input: 'bg-white border-[#cbd5e1] text-[#1c2430] placeholder:text-[#64748b]',
        btn: 'bg-white border-[#cbd5e1] text-[#1e293b] hover:bg-[#f1ede4]',
      }
    : {
        backdrop: 'bg-slate-950/85',
        shell: 'bg-slate-950 text-slate-100 border-slate-700',
        header: 'bg-slate-900 border-slate-800 text-slate-100',
        sidebar: 'bg-slate-900/80 border-slate-800 text-slate-300',
        tocActive: 'bg-sky-600 text-white font-semibold',
        tocIdle: 'text-slate-300 hover:bg-slate-800',
        card: 'bg-slate-900/80 border-slate-800',
        subCard: 'bg-slate-950/70 border-slate-800',
        heading: 'text-sky-300',
        muted: 'text-slate-400',
        eqBox: 'bg-slate-900 border-slate-700 text-sky-100',
        tableHead: 'bg-slate-800 text-sky-200 border-slate-700',
        tableCell: 'border-slate-800 text-slate-200',
        input: 'bg-slate-950 border-slate-700 text-slate-100 placeholder:text-slate-500',
        btn: 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800',
      };

  const renderCallout = (c: TextbookCallout, idx: number) => {
    const styles =
      c.kind === 'principle'
        ? paperMode
          ? 'border-l-4 border-[#1a4b84] bg-[#eef4fb] text-[#1e293b]'
          : 'border-l-4 border-sky-500 bg-sky-950/35 text-slate-100'
        : c.kind === 'cop'
        ? paperMode
          ? 'border-l-4 border-[#b45309] bg-[#fffbeb] text-[#1e293b]'
          : 'border-l-4 border-amber-500 bg-amber-950/30 text-amber-100'
        : paperMode
        ? 'border-l-4 border-[#b91c1c] bg-[#fef2f2] text-[#1e293b]'
        : 'border-l-4 border-rose-500 bg-rose-950/30 text-rose-100';

    const Icon = c.kind === 'principle' ? Lightbulb : c.kind === 'cop' ? Scale : AlertTriangle;
    const badge =
      c.kind === 'principle'
        ? '原則原理 · Key Principle'
        : c.kind === 'cop'
        ? '屋宇署條文精要 · HK BD CoP Spotlight'
        : '工程警戒 · Engineering Caution';

    return (
      <div key={idx} className={`rounded-r-lg px-4 py-3 space-y-1.5 ${styles}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide">
            <Icon className="h-4 w-4 shrink-0" />
            <span>{badge}</span>
          </div>
          {c.clauseRef &&
            (c.pdfUrl ? (
              <a
                href={c.pdfUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-mono underline underline-offset-2"
              >
                {c.clauseRef} <ExternalLink className="h-3 w-3" />
              </a>
            ) : (
              <span className="text-xs font-mono">{c.clauseRef}</span>
            ))}
        </div>
        <div className="font-bold text-sm">
          {c.titleZh} <span className="font-normal opacity-75">· {c.titleEn}</span>
        </div>
        <p className="text-[13.5px] leading-relaxed">{c.bodyZh}</p>
        <p className="text-xs opacity-80 leading-relaxed">{c.bodyEn}</p>
      </div>
    );
  };

  const parts = Array.from(new Set(TEXTBOOK.chapters.map((c) => c.partZh)));

  const selectTarget = (t: ViewTarget) => {
    setTarget(t);
    setQuery('');
    setMobileTocOpen(false);
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-3 lg:p-5 print:hidden ${th.backdrop} backdrop-blur-xs`}
      role="dialog"
      aria-modal="true"
      aria-label="HKStructViz 線上專業教科書 Online Structural Textbook"
      data-testid="online-textbook-reader"
      data-theme={paperMode ? 'paper' : 'dark'}
    >
      <div className={`flex h-full w-full max-w-[1440px] flex-col overflow-hidden sm:rounded-xl border shadow-2xl ${th.shell}`}>
        {/* Top Reader Toolbar */}
        <header className={`flex flex-wrap items-center justify-between gap-2 border-b px-3 sm:px-4 py-2.5 shrink-0 ${th.header}`}>
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileTocOpen((v) => !v)}
              className={`lg:hidden rounded-md border p-1.5 ${th.btn}`}
              aria-label="切換目錄 Toggle TOC"
            >
              <Menu className="h-4 w-4" />
            </button>
            <BookOpen className={`h-5 w-5 shrink-0 ${th.heading}`} />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold truncate">
                  {TEXTBOOK.meta.bookTitleZh}
                </h2>
                <span className="hidden sm:inline-block rounded-full border border-current/25 px-2 py-0.5 font-mono text-[10.5px] font-semibold">
                  v{version}
                </span>
              </div>
              <p className={`hidden md:block text-[11px] truncate ${th.muted}`}>
                {TEXTBOOK.meta.editionNoteZh}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* Live Search */}
            <div className="relative">
              <Search className={`pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 ${th.muted}`} />
              <input
                type="search"
                data-testid="textbook-search-input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜尋條文 / 關鍵字 (Table 4.2, Eq. 7.1, 預應力...)"
                className={`w-44 sm:w-64 rounded-md border pl-8 pr-2.5 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500 ${th.input}`}
              />
            </div>

            {/* Paper Light / Dark Toggle */}
            <button
              type="button"
              data-testid="textbook-theme-toggle"
              onClick={() => setPaperMode((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-semibold ${th.btn}`}
              title="切換紙本淺色模式／深色模式"
            >
              {paperMode ? (
                <>
                  <Moon className="h-3.5 w-3.5" /> 深色 Dark
                </>
              ) : (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-400" /> 紙本淺色 Paper
                </>
              )}
            </button>

            {/* Font Size Switcher */}
            <div className={`hidden sm:inline-flex rounded-md border overflow-hidden text-[11px] ${th.btn}`}>
              {(['sm', 'md', 'lg'] as const).map((sz, i) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setFontScale(sz)}
                  className={`px-2 py-1 font-semibold ${
                    fontScale === sz
                      ? paperMode
                        ? 'bg-[#1a4b84] text-white'
                        : 'bg-sky-600 text-white'
                      : ''
                  }`}
                >
                  {i === 0 ? 'A-' : i === 1 ? 'A' : 'A+'}
                </button>
              ))}
            </div>

            {/* Download Compiled Typst Textbook PDF */}
            <a
              href={manualPdfUrl}
              download={manualPdfFilename}
              target="_blank"
              rel="noreferrer"
              data-testid="textbook-download-pdf"
              className="inline-flex items-center gap-1 rounded-md bg-emerald-700 hover:bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white transition-colors"
            >
              <Download className="h-3.5 w-3.5" /> 下載 PDF
            </a>

            <button
              type="button"
              onClick={onClose}
              aria-label="關閉線上教科書 Close Reader"
              className={`rounded-md border p-1.5 ${th.btn}`}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Main Split Layout: Sticky TOC Sidebar + Scrollable Academic Article */}
        <div className="flex flex-1 min-h-0 overflow-hidden relative">
          {/* TOC Sidebar */}
          <aside
            data-testid="textbook-toc"
            className={`${
              mobileTocOpen ? 'fixed inset-y-0 left-0 z-30 w-72 shadow-2xl' : 'hidden'
            } lg:static lg:block lg:w-72 xl:w-80 shrink-0 border-r overflow-y-auto p-3 space-y-4 ${th.sidebar}`}
          >
            <div className="flex items-center justify-between lg:hidden pb-2 border-b border-current/10">
              <span className="text-xs font-bold uppercase tracking-wider">教科書目錄 Contents</span>
              <button type="button" onClick={() => setMobileTocOpen(false)} className="p-1">
                <X className="h-4 w-4" />
              </button>
            </div>

            {parts.map((partName) => (
              <div key={partName} className="space-y-1">
                <div className={`px-2 text-[10.5px] font-bold uppercase tracking-wider ${th.muted}`}>
                  {partName}
                </div>
                {TEXTBOOK.chapters
                  .filter((c) => c.partZh === partName)
                  .map((ch) => {
                    const active = !query && target.kind === 'chapter' && target.id === ch.id;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => selectTarget({ kind: 'chapter', id: ch.id })}
                        className={`w-full text-left rounded-md px-2.5 py-1.5 text-xs transition-colors ${
                          active ? th.tocActive : th.tocIdle
                        }`}
                      >
                        <span className="font-mono font-bold mr-1.5">Ch.{ch.number}</span>
                        <span>{ch.titleZh}</span>
                      </button>
                    );
                  })}
              </div>
            ))}

            <div className="space-y-1 pt-2 border-t border-current/10">
              <div className={`px-2 text-[10.5px] font-bold uppercase tracking-wider ${th.muted}`}>
                工程標準附錄 Appendices
              </div>
              <button
                type="button"
                onClick={() => selectTarget({ kind: 'appendix-a' })}
                className={`w-full text-left rounded-md px-2.5 py-1.5 text-xs transition-colors ${
                  !query && target.kind === 'appendix-a' ? th.tocActive : th.tocIdle
                }`}
              >
                <span className="font-mono font-bold mr-1.5">App.A</span>
                屋宇署 39 本守則與 Geoguides
              </button>
              <button
                type="button"
                onClick={() => selectTarget({ kind: 'appendix-b' })}
                className={`w-full text-left rounded-md px-2.5 py-1.5 text-xs transition-colors ${
                  !query && target.kind === 'appendix-b' ? th.tocActive : th.tocIdle
                }`}
              >
                <span className="font-mono font-bold mr-1.5">App.B</span>
                標準鋼筋面積與箍筋 Asv/sv 表
              </button>
              <button
                type="button"
                onClick={() => selectTarget({ kind: 'appendix-c' })}
                className={`w-full text-left rounded-md px-2.5 py-1.5 text-xs transition-colors ${
                  !query && target.kind === 'appendix-c' ? th.tocActive : th.tocIdle
                }`}
              >
                <span className="font-mono font-bold mr-1.5">App.C</span>
                6 大手算核對法則與版本演進
              </button>
            </div>
          </aside>

          {/* Main Reading Canvas */}
          <article className="flex-1 overflow-y-auto px-4 sm:px-8 lg:px-12 py-6 sm:py-8">
            <div className={`mx-auto max-w-4xl space-y-8 ${proseSizeClass}`}>
              {/* SEARCH RESULTS VIEW */}
              {searchResults ? (
                <section className="space-y-6" data-testid="textbook-search-results">
                  <div className="flex items-center justify-between border-b pb-3 border-current/15">
                    <h3 className={`text-lg font-bold ${th.heading}`}>
                      搜尋結果：「{query}」
                    </h3>
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      className={`rounded-md border px-2.5 py-1 text-xs ${th.btn}`}
                    >
                      清除搜尋 Clear
                    </button>
                  </div>

                  {searchResults.chapters.length > 0 && (
                    <div className="space-y-2">
                      <h4 className={`text-xs font-bold uppercase tracking-wider ${th.muted}`}>
                        匹配章節 Chapters ({searchResults.chapters.length})
                      </h4>
                      {searchResults.chapters.map((ch) => (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => selectTarget({ kind: 'chapter', id: ch.id })}
                          className={`block w-full text-left rounded-lg border p-3 ${th.card}`}
                        >
                          <div className={`font-bold text-sm ${th.heading}`}>
                            Chapter {ch.number}: {ch.titleZh} · {ch.titleEn}
                          </div>
                          <div className={`text-xs mt-0.5 ${th.muted}`}>{ch.subtitleZh}</div>
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.examples.length > 0 && (
                    <div className="space-y-2">
                      <h4 className={`text-xs font-bold uppercase tracking-wider ${th.muted}`}>
                        匹配單一數據源算例 Worked Examples ({searchResults.examples.length})
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {searchResults.examples.map((ex) => (
                          <div key={ex.id} className={`rounded-lg border p-3 space-y-2 ${th.card}`}>
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-xs font-bold text-sky-600 dark:text-sky-300">
                                {ex.id} · {ex.badge}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  onLoadWorkedExample(ex.id);
                                  onClose();
                                }}
                                className="inline-flex items-center gap-1 rounded bg-sky-600 hover:bg-sky-500 px-2 py-0.5 text-[11px] font-semibold text-white"
                              >
                                <PlayCircle className="h-3 w-3" /> 載入工作區
                              </button>
                            </div>
                            <div className="text-xs font-bold">{ex.titleZh}</div>
                            <div className={`text-[11px] ${th.muted}`}>{ex.copClause}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {searchResults.codes.length > 0 && (
                    <div className="space-y-2">
                      <h4 className={`text-xs font-bold uppercase tracking-wider ${th.muted}`}>
                        匹配香港屋宇署官方規範 HK BD Publications ({searchResults.codes.length})
                      </h4>
                      {searchResults.codes.map((c) => (
                        <div key={c.no} className={`rounded-lg border p-3 text-xs space-y-1 ${th.card}`}>
                          <div className="flex items-center justify-between gap-2">
                            <a
                              href={c.url}
                              target="_blank"
                              rel="noreferrer"
                              className={`font-bold underline underline-offset-2 ${th.heading}`}
                            >
                              #{c.no} {c.title}
                            </a>
                            <span className="font-mono text-[10.5px] opacity-75">{c.edition}</span>
                          </div>
                          <p className={th.muted}>{c.scopeZh}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {searchResults.chapters.length === 0 &&
                    searchResults.examples.length === 0 &&
                    searchResults.codes.length === 0 && (
                      <p className={`text-sm ${th.muted}`}>找不到符合「{query}」的章節、算例或屋宇署條文。</p>
                    )}
                </section>
              ) : activeChapter ? (
                /* CHAPTER VIEW */
                <div className="space-y-7" data-testid={`textbook-chapter-${activeChapter.id}`}>
                  {/* Chapter Opener Banner */}
                  <section className={`rounded-xl border p-5 sm:p-6 space-y-4 ${th.card}`}>
                    <div className="space-y-1">
                      <div className={`text-xs font-bold uppercase tracking-widest ${th.muted}`}>
                        {activeChapter.partZh} · {activeChapter.partEn}
                      </div>
                      <div className="flex items-baseline gap-3">
                        <span
                          className={`font-serif text-3xl sm:text-4xl font-black tracking-tight ${th.heading}`}
                        >
                          Ch.{activeChapter.number}
                        </span>
                        <h1 className={`font-serif text-xl sm:text-2xl font-bold leading-snug ${th.heading}`}>
                          {activeChapter.titleZh}
                        </h1>
                      </div>
                      <div className={`text-sm font-medium ${th.muted}`}>{activeChapter.titleEn}</div>
                      <p className={`text-xs pt-1 ${th.muted}`}>{activeChapter.subtitleZh}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-current/10">
                      <div className={`rounded-lg border p-3.5 space-y-1.5 ${th.subCard}`}>
                        <div className={`text-xs font-bold uppercase tracking-wider ${th.heading}`}>
                          學習目標 · Learning Objectives
                        </div>
                        <ul className="list-disc pl-4 space-y-1 text-xs leading-relaxed">
                          {activeChapter.learningObjectivesZh.map((obj, i) => (
                            <li key={i}>{obj}</li>
                          ))}
                        </ul>
                      </div>

                      <div className={`rounded-lg border p-3.5 space-y-1.5 ${th.subCard}`}>
                        <div className={`text-xs font-bold uppercase tracking-wider ${th.heading}`}>
                          核心屋宇署條文 · Key HK BD CoP Clauses
                        </div>
                        <ul className="space-y-1.5 text-xs">
                          {activeChapter.keyClauses.map((kc, i) => (
                            <li key={i} className="leading-snug">
                              {kc.pdfUrl ? (
                                <a
                                  href={kc.pdfUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className={`font-mono font-bold underline underline-offset-2 ${th.heading}`}
                                >
                                  {kc.clause} <ExternalLink className="inline h-3 w-3" />
                                </a>
                              ) : (
                                <span className="font-mono font-bold">{kc.clause}</span>
                              )}
                              <span className={`ml-1.5 ${th.muted}`}>— {kc.descZh}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </section>

                  {/* Native Engineering Vector Diagram */}
                  {activeChapter.diagramId && (
                    <figure className={`rounded-xl border p-4 space-y-2.5 ${th.card}`}>
                      <TextbookDiagram id={activeChapter.diagramId} paperMode={paperMode} />
                      <figcaption className={`text-xs leading-relaxed ${th.muted}`}>
                        <strong>{activeChapter.diagramCaptionZh}</strong>
                        {activeChapter.diagramCaptionEn && (
                          <div className="mt-0.5 opacity-85">{activeChapter.diagramCaptionEn}</div>
                        )}
                      </figcaption>
                    </figure>
                  )}

                  {/* Sections */}
                  {activeChapter.sections.map((sec) => (
                    <section key={sec.id} className="space-y-4">
                      <div className="border-b border-current/15 pb-1.5">
                        <h2 className={`text-lg font-bold ${th.heading}`}>{sec.headingZh}</h2>
                        <div className={`text-xs font-medium ${th.muted}`}>{sec.headingEn}</div>
                      </div>

                      <div className="space-y-3 leading-[1.8]">
                        {sec.paragraphsZh.map((p, idx) => (
                          <div key={idx} className="space-y-1">
                            <p>{p}</p>
                            {sec.paragraphsEn[idx] && (
                              <p className={`text-[13px] leading-relaxed ${th.muted}`}>
                                {sec.paragraphsEn[idx]}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Numbered KaTeX Equations */}
                      {sec.equations && sec.equations.length > 0 && (
                        <div className="space-y-2.5">
                          {sec.equations.map((eq) => (
                            <div
                              key={eq.eqNo}
                              className={`rounded-lg border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${th.eqBox}`}
                            >
                              <div className="space-y-1 overflow-x-auto flex-1">
                                <div className={`text-[11px] font-semibold ${th.muted}`}>
                                  {eq.labelZh} · {eq.labelEn}
                                </div>
                                <MathBlock latex={eq.latex} />
                              </div>
                              <span className="font-mono text-xs font-bold shrink-0 opacity-75">
                                ({eq.eqNo})
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Structured Tables */}
                      {sec.tables &&
                        sec.tables.map((tbl, tIdx) => (
                          <div key={tIdx} className="space-y-1.5">
                            <div className={`text-xs font-bold ${th.heading}`}>{tbl.captionZh}</div>
                            <div className="overflow-x-auto rounded-lg border border-current/15">
                              <table className="w-full border-collapse text-xs">
                                <thead>
                                  <tr>
                                    {tbl.headers.map((h) => (
                                      <th
                                        key={h}
                                        className={`border px-2.5 py-2 text-left font-bold ${th.tableHead}`}
                                      >
                                        {h}
                                      </th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody>
                                  {tbl.rows.map((row, rIdx) => (
                                    <tr key={rIdx}>
                                      {row.map((cell, cIdx) => (
                                        <td
                                          key={cIdx}
                                          className={`border px-2.5 py-1.5 ${
                                            cIdx === 0 ? 'font-semibold' : 'font-mono'
                                          } ${th.tableCell}`}
                                        >
                                          {cell}
                                        </td>
                                      ))}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        ))}

                      {/* Pedagogical Callouts */}
                      {sec.callouts && sec.callouts.map(renderCallout)}
                    </section>
                  ))}

                  {/* Special PolyU CSE30310 Lecture 5 Continuous T-Beam ABCD Case Study in Chapter 3 */}
                  {activeChapter.id === 'ch3-beam' && (
                    <section
                      data-testid="textbook-polyu-abcd"
                      className={`rounded-xl border-2 p-5 space-y-4 ${
                        paperMode
                          ? 'border-[#1a4b84]/40 bg-white'
                          : 'border-sky-500/40 bg-slate-900/90'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <span className="inline-block rounded bg-amber-600/15 border border-amber-600/40 px-2 py-0.5 text-[10.5px] font-bold text-amber-700 dark:text-amber-300">
                            PolyU CSE30310 Lecture 5 經典大學教程專題
                          </span>
                          <h3 className={`text-base sm:text-lg font-bold ${th.heading}`}>
                            {TEXTBOOK.continuousTBeamCaseStudy.titleZh}
                          </h3>
                          <div className={`text-xs ${th.muted}`}>
                            {TEXTBOOK.continuousTBeamCaseStudy.sourceNote}
                          </div>
                        </div>
                        <button
                          type="button"
                          data-testid="load-polyu-abcd-btn"
                          onClick={() => {
                            onLoadContinuousTBeamCase(TEXTBOOK.continuousTBeamCaseStudy.loadableBeamInputs);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1a4b84] hover:bg-[#153c6a] px-3 py-2 text-xs font-bold text-white shadow-sm shrink-0"
                        >
                          <PlayCircle className="h-4 w-4" /> 載入此連續 T 梁至互動工作區
                        </button>
                      </div>

                      <p className="text-[13.5px] leading-relaxed">
                        {TEXTBOOK.continuousTBeamCaseStudy.problemZh}
                      </p>

                      <TextbookDiagram id="continuous-tbeam-abcd" paperMode={paperMode} />

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                        {TEXTBOOK.continuousTBeamCaseStudy.givenSummary.map((g) => (
                          <div key={g.label} className={`rounded border px-2.5 py-1.5 ${th.subCard}`}>
                            <div className={`text-[10px] ${th.muted}`}>{g.label}</div>
                            <div className="font-mono font-bold">{g.value}</div>
                          </div>
                        ))}
                      </div>

                      <div className="space-y-3">
                        {TEXTBOOK.continuousTBeamCaseStudy.steps.map((st) => (
                          <div key={st.stepNo} className={`rounded-lg border p-3.5 space-y-2 ${th.subCard}`}>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className={`text-xs font-bold ${th.heading}`}>
                                {st.stepNo} · {st.headingZh}
                              </div>
                              <span className="rounded-full bg-emerald-600/15 border border-emerald-600/35 px-2 py-0.5 font-mono text-[10.5px] font-bold text-emerald-700 dark:text-emerald-300">
                                {st.resultBadge}
                              </span>
                            </div>
                            <p className="text-xs leading-relaxed">{st.summaryZh}</p>
                            <div className={`rounded border px-3 py-2 overflow-x-auto ${th.eqBox}`}>
                              <MathBlock latex={st.latex} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* Linked Single-Source Worked Examples for this Chapter */}
                  {activeChapter.exampleIds && activeChapter.exampleIds.length > 0 && (
                    <section className="space-y-3 pt-2">
                      <div className="border-b border-current/15 pb-1.5">
                        <h2 className={`text-lg font-bold ${th.heading}`}>
                          本章單一數據源實算算例 · Chapter Worked Examples ({activeChapter.exampleIds.length})
                        </h2>
                        <p className={`text-xs ${th.muted}`}>
                          全數結果與離線 Typst PDF 及獨立 Python 145 項驗算完全一致；點擊按鈕即可於互動 3D 工作區重現！
                        </p>
                      </div>

                      <div className="space-y-3">
                        {activeChapter.exampleIds.map((eid) => {
                          const ex = SNAPSHOT.examples.find((e) => e.id === eid);
                          if (!ex) return null;
                          const metrics = summarizeSnapshotOutputs(ex);
                          return (
                            <div
                              key={ex.id}
                              data-testid={`textbook-example-${ex.id}`}
                              className={`rounded-xl border p-4 space-y-2.5 ${th.card}`}
                            >
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="rounded bg-sky-600/15 border border-sky-600/30 px-2 py-0.5 font-mono text-xs font-bold text-sky-700 dark:text-sky-300">
                                      {ex.id}
                                    </span>
                                    <span className="font-bold text-sm">{ex.titleZh}</span>
                                  </div>
                                  <div className={`text-xs mt-0.5 ${th.muted}`}>
                                    {ex.titleEn} · <span className="font-mono">{ex.copClause}</span>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  data-testid={`textbook-load-${ex.id}`}
                                  onClick={() => {
                                    onLoadWorkedExample(ex.id);
                                    onClose();
                                  }}
                                  className="inline-flex items-center gap-1 rounded-md bg-sky-600 hover:bg-sky-500 px-2.5 py-1.5 text-xs font-semibold text-white shrink-0"
                                >
                                  <PlayCircle className="h-3.5 w-3.5" /> 載入此例至工作區
                                </button>
                              </div>

                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                                {metrics.map((m) => (
                                  <div key={m.label} className={`rounded border px-2.5 py-1.5 ${th.subCard}`}>
                                    <div className={`text-[10px] ${th.muted}`}>{m.label}</div>
                                    <div className="font-mono font-bold truncate">{m.value}</div>
                                  </div>
                                ))}
                              </div>

                              {ex.independentRef?.formula && (
                                <div className={`text-[11px] font-mono ${th.muted}`}>
                                  獨立手算對照：{ex.independentRef.formula}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  )}
                </div>
              ) : target.kind === 'appendix-a' ? (
                /* APPENDIX A: 39 HK BD CODES + CEDD GEOGUIDES */
                <section className="space-y-6" data-testid="textbook-appendix-a">
                  <div className={`rounded-xl border p-5 space-y-2 ${th.card}`}>
                    <div className={`text-xs font-bold uppercase tracking-wider ${th.muted}`}>Appendix A</div>
                    <h1 className={`font-serif text-2xl font-bold ${th.heading}`}>
                      香港屋宇署全部 39 本作業守則、設計手冊與指引總目暨 CEDD Geoguides 1–7
                    </h1>
                    <p className={`text-xs ${th.muted}`}>
                      完整對照屋宇署官方總覽頁（bd.gov.hk）五大分類共 39 份法定／視作滿足文件，以及土木工程拓展署土力工程處（GEO）7 本岩土工程指南。
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {['ALL', 'Structure', 'Site and Building Works', 'Planning and Construction', 'Miscellaneous', 'Guidelines'].map(
                      (cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setBdCatFilter(cat)}
                          className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${
                            bdCatFilter === cat ? th.tocActive : th.btn
                          }`}
                        >
                          {cat === 'ALL' ? `全部 (${TEXTBOOK.bdCodesCatalogue.length})` : cat}
                        </button>
                      )
                    )}
                  </div>

                  <div className="overflow-x-auto rounded-lg border border-current/15">
                    <table className="w-full border-collapse text-xs">
                      <thead>
                        <tr>
                          <th className={`border px-2 py-2 text-left ${th.tableHead}`}>#</th>
                          <th className={`border px-2 py-2 text-left ${th.tableHead}`}>分類</th>
                          <th className={`border px-2 py-2 text-left ${th.tableHead}`}>官方文件名稱 Official Title</th>
                          <th className={`border px-2 py-2 text-left ${th.tableHead}`}>現行版本 / 修訂</th>
                          <th className={`border px-2 py-2 text-left ${th.tableHead}`}>適用範疇摘要</th>
                        </tr>
                      </thead>
                      <tbody>
                        {TEXTBOOK.bdCodesCatalogue
                          .filter((c) => bdCatFilter === 'ALL' || c.category === bdCatFilter)
                          .map((c) => (
                            <tr key={c.no}>
                              <td className={`border px-2 py-1.5 font-mono font-bold ${th.tableCell}`}>{c.no}</td>
                              <td className={`border px-2 py-1.5 whitespace-nowrap ${th.tableCell}`}>{c.categoryZh}</td>
                              <td className={`border px-2 py-1.5 font-semibold ${th.tableCell}`}>
                                <a
                                  href={c.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className={`underline underline-offset-2 ${th.heading}`}
                                >
                                  {c.title} <ExternalLink className="inline h-3 w-3" />
                                </a>
                              </td>
                              <td className={`border px-2 py-1.5 font-mono text-[11px] ${th.tableCell}`}>{c.edition}</td>
                              <td className={`border px-2 py-1.5 ${th.tableCell}`}>{c.scopeZh}</td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="space-y-2">
                    <h2 className={`text-lg font-bold ${th.heading}`}>
                      CEDD 土力工程處岩土工程指南（Geoguides 1–7，良好實務建議標準）
                    </h2>
                    <div className="overflow-x-auto rounded-lg border border-current/15">
                      <table className="w-full border-collapse text-xs">
                        <thead>
                          <tr>
                            <th className={`border px-2 py-2 text-left ${th.tableHead}`}>編號</th>
                            <th className={`border px-2 py-2 text-left ${th.tableHead}`}>指南名稱</th>
                            <th className={`border px-2 py-2 text-left ${th.tableHead}`}>版本</th>
                            <th className={`border px-2 py-2 text-left ${th.tableHead}`}>核心工程內容</th>
                          </tr>
                        </thead>
                        <tbody>
                          {TEXTBOOK.ceddGeoguides.map((g) => (
                            <tr key={g.no}>
                              <td className={`border px-2 py-1.5 font-mono font-bold ${th.tableCell}`}>GG{g.no}</td>
                              <td className={`border px-2 py-1.5 font-semibold ${th.tableCell}`}>
                                <a href={g.url} target="_blank" rel="noreferrer" className={`underline ${th.heading}`}>
                                  {g.title}
                                </a>
                              </td>
                              <td className={`border px-2 py-1.5 font-mono ${th.tableCell}`}>{g.edition}</td>
                              <td className={`border px-2 py-1.5 ${th.tableCell}`}>{g.scopeZh}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </section>
              ) : target.kind === 'appendix-b' ? (
                /* APPENDIX B: STANDARD REBAR AREA & LINK TABLES (PolyU Lecture 8 reinforcement.pdf) */
                <section className="space-y-5" data-testid="textbook-appendix-b">
                  <div className={`rounded-xl border p-5 space-y-2 ${th.card}`}>
                    <div className={`text-xs font-bold uppercase tracking-wider ${th.muted}`}>Appendix B</div>
                    <h1 className={`font-serif text-2xl font-bold ${th.heading}`}>
                      香港標準鋼筋截面積與箍筋 Asv/sv 查表（CS2:2012 &amp; PolyU Lecture 8）
                    </h1>
                    <p className={`text-xs ${th.muted}`}>{TEXTBOOK.rebarTables.sourceNote}</p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: 'bars', label: '表 B.1：1–12 支鋼筋面積 (mm²)' },
                      { id: 'spacing', label: '表 B.2：樓板／牆每米面積 (mm²/m)' },
                      { id: 'links', label: '表 B.3：雙肢箍筋 Asv/sv (mm²/mm)' },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setRebarTab(tab.id as 'bars' | 'spacing' | 'links')}
                        className={`rounded-md border px-3 py-1.5 text-xs font-semibold ${
                          rebarTab === tab.id ? th.tocActive : th.btn
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {rebarTab === 'bars' && (
                    <div className="overflow-x-auto rounded-lg border border-current/15">
                      <table className="w-full border-collapse text-xs font-mono">
                        <thead>
                          <tr>
                            <th className={`border px-2 py-2 text-left ${th.tableHead}`}>φ (mm)</th>
                            {TEXTBOOK.rebarTables.barCounts.map((n) => (
                              <th key={n} className={`border px-2 py-2 text-right ${th.tableHead}`}>
                                {n} 支
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {TEXTBOOK.rebarTables.barDiasMm.map((d) => (
                            <tr key={d}>
                              <td className={`border px-2 py-1.5 font-bold ${th.tableCell}`}>T{d}</td>
                              {TEXTBOOK.rebarTables.barCountAreasMm2[String(d)].map((area, i) => (
                                <td key={i} className={`border px-2 py-1.5 text-right ${th.tableCell}`}>
                                  {area}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {rebarTab === 'spacing' && (
                    <div className="overflow-x-auto rounded-lg border border-current/15">
                      <table className="w-full border-collapse text-xs font-mono">
                        <thead>
                          <tr>
                            <th className={`border px-2 py-2 text-left ${th.tableHead}`}>φ \ 間距 (mm)</th>
                            {TEXTBOOK.rebarTables.spacingsMm.map((s) => (
                              <th key={s} className={`border px-2 py-2 text-right ${th.tableHead}`}>
                                @{s}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {TEXTBOOK.rebarTables.barDiasMm.map((d) => (
                            <tr key={d}>
                              <td className={`border px-2 py-1.5 font-bold ${th.tableCell}`}>T{d}</td>
                              {TEXTBOOK.rebarTables.barSpacingAreasMm2PerM[String(d)].map((area, i) => (
                                <td key={i} className={`border px-2 py-1.5 text-right ${th.tableCell}`}>
                                  {area}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {rebarTab === 'links' && (
                    <div className="overflow-x-auto rounded-lg border border-current/15">
                      <table className="w-full border-collapse text-xs font-mono">
                        <thead>
                          <tr>
                            <th className={`border px-2 py-2 text-left ${th.tableHead}`}>雙肢 2L \ sv</th>
                            {TEXTBOOK.rebarTables.linkSpacingsMm.map((s) => (
                              <th key={s} className={`border px-2 py-2 text-right ${th.tableHead}`}>
                                @{s}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {TEXTBOOK.rebarTables.linkDiasMm.map((d) => (
                            <tr key={d}>
                              <td className={`border px-2 py-1.5 font-bold ${th.tableCell}`}>2L-φ{d}</td>
                              {TEXTBOOK.rebarTables.linkTwoLegAsvOverSv[String(d)].map((ratio, i) => (
                                <td key={i} className={`border px-2 py-1.5 text-right ${th.tableCell}`}>
                                  {ratio.toFixed(3)}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              ) : (
                /* APPENDIX C: 6 SANITY RULES + CHANGELOG */
                <section className="space-y-6" data-testid="textbook-appendix-c">
                  <div className={`rounded-xl border p-5 space-y-2 ${th.card}`}>
                    <div className={`text-xs font-bold uppercase tracking-wider ${th.muted}`}>Appendix C</div>
                    <h1 className={`font-serif text-2xl font-bold ${th.heading}`}>
                      6 大結構工程合理性手算核對法則與版本演進摘要
                    </h1>
                    <p className={`text-xs ${th.muted}`}>
                      任何軟件輸出皆須通過獨立工程師心算／手算量級檢核（Sanity Check），切勿盲信電腦結果。
                    </p>
                  </div>

                  <div className="space-y-3">
                    {TEXTBOOK.sanityRules.map((rule) => (
                      <div key={rule.no} className={`rounded-xl border p-4 space-y-2 ${th.card}`}>
                        <div className={`font-bold text-sm ${th.heading}`}>
                          [{rule.no}] {rule.titleZh} · {rule.titleEn}
                        </div>
                        <div className={`rounded border px-3 py-2 overflow-x-auto ${th.eqBox}`}>
                          <MathBlock latex={rule.formulaLatex} />
                        </div>
                        <p className="text-xs leading-relaxed">{rule.guidanceZh}</p>
                        <p className={`text-[11.5px] ${th.muted}`}>{rule.guidanceEn}</p>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2">
                    <h2 className={`text-lg font-bold ${th.heading}`}>近期版本演進摘要 Recent Releases</h2>
                    {CHANGELOG.slice(0, 6).map((c) => (
                      <div key={c.version} className={`rounded-lg border p-3.5 space-y-1 text-xs ${th.card}`}>
                        <div className="flex items-center justify-between font-mono font-bold">
                          <span className={th.heading}>v{c.version}</span>
                          <span className={th.muted}>{c.releaseDate}</span>
                        </div>
                        <p className="leading-relaxed">{c.summary}</p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Bottom Prev / Next Chapter Navigation */}
              {!searchResults && currentNavIdx >= 0 && (
                <nav className="flex items-center justify-between gap-3 border-t border-current/15 pt-5 pb-4">
                  {currentNavIdx > 0 ? (
                    <button
                      type="button"
                      onClick={() => selectTarget(navOrder[currentNavIdx - 1].target)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold ${th.btn}`}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      <span className="truncate max-w-[180px] sm:max-w-xs">
                        {navOrder[currentNavIdx - 1].label}
                      </span>
                    </button>
                  ) : (
                    <span />
                  )}
                  {currentNavIdx < navOrder.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => selectTarget(navOrder[currentNavIdx + 1].target)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold ${th.btn}`}
                    >
                      <span className="truncate max-w-[180px] sm:max-w-xs">
                        {navOrder[currentNavIdx + 1].label}
                      </span>
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <span />
                  )}
                </nav>
              )}
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}
