import { useState } from 'react';
import { BookMarked, CheckCircle2, Download, FolderOpen, ShieldAlert, X } from 'lucide-react';
import {
  ALL_WORKED_EXAMPLES,
  type AnyWorkedExample,
} from '../data/workedExamples';
import { useWorkedExampleStore } from '../store/useWorkedExampleStore';
import type { ActiveElement } from '../types/structural';

interface WorkedExamplesModalProps {
  open: boolean;
  activeElement: ActiveElement;
  onClose: () => void;
  onExportCurrentCopy: () => void;
}

const ELEMENT_TABS: { id: ActiveElement; label: string }[] = [
  { id: 'beam', label: '梁 Beam (5)' },
  { id: 'column', label: '柱 Column (5)' },
  { id: 'slab', label: '樓板 Slab (5)' },
  { id: 'wall', label: '牆 Wall (5)' },
  { id: 'staircase', label: '樓梯 Staircase (5)' },
  { id: 'pad-footing', label: '獨立基礎 Pad Footing (5)' },
  { id: 'pile-cap', label: '樁承台 Pile Cap (5)' },
];

export function WorkedExamplesModal({
  open,
  activeElement,
  onClose,
  onExportCurrentCopy,
}: WorkedExamplesModalProps) {
  const [selectedTab, setSelectedTab] = useState<ActiveElement>(activeElement === 'project' ? 'beam' : activeElement);
  const [pendingExample, setPendingExample] = useState<AnyWorkedExample | null>(null);
  const { isElementDirty, loadExampleById, loadedByElement } = useWorkedExampleStore();

  if (!open) return null;

  const list = ALL_WORKED_EXAMPLES.filter((ex) => ex.element === selectedTab);

  const handleRequestOpen = (example: AnyWorkedExample) => {
    if (isElementDirty(example.element)) {
      setPendingExample(example);
      return;
    }
    loadExampleById(example.id);
    setPendingExample(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-3 sm:p-6 print:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="算例庫 Worked Examples Library"
      data-testid="worked-examples-modal"
    >
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-slate-700 bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <BookMarked className="h-5 w-5 text-sky-400" />
            <div>
              <h2 className="text-sm font-bold text-white">
                算例庫 · Worked Examples Library ({ALL_WORKED_EXAMPLES.length} Verified Cases)
              </h2>
              <p className="text-[11px] text-slate-400">
                單一數據源完整輸入快照（不依賴瀏覽器快取或預設補欄）· Single-source complete inputs with independent verification
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉算例庫 / Close"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Dirty-state confirmation overlay */}
        {pendingExample && (
          <div
            className="border-b border-amber-500/40 bg-amber-950/50 px-4 py-3"
            role="alert"
            data-testid="dirty-load-guard"
          >
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <div className="flex-1 space-y-2">
                <p className="text-xs font-semibold text-amber-200">
                  工作區已有未儲存修改，載入「{pendingExample.id}」前請選擇處理方式 / Unsaved changes detected before loading {pendingExample.id}:
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    data-testid="dirty-guard-save-and-open"
                    onClick={() => {
                      onExportCurrentCopy();
                      loadExampleById(pendingExample.id);
                      setPendingExample(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-emerald-500/50 bg-emerald-500/20 px-2.5 py-1 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/30"
                  >
                    <Download className="h-3.5 w-3.5" /> 另存副本 JSON 並載入 / Export Copy & Open
                  </button>
                  <button
                    type="button"
                    data-testid="dirty-guard-overwrite"
                    onClick={() => {
                      loadExampleById(pendingExample.id);
                      setPendingExample(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-amber-500/50 bg-amber-500/20 px-2.5 py-1 text-xs font-semibold text-amber-200 hover:bg-amber-500/30"
                  >
                    直接覆蓋載入 / Overwrite & Open
                  </button>
                  <button
                    type="button"
                    data-testid="dirty-guard-cancel"
                    onClick={() => setPendingExample(null)}
                    className="rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-700"
                  >
                    取消 / Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Element Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-slate-800 bg-slate-950/60 px-4 py-2">
          {ELEMENT_TABS.map((tab) => {
            const active = selectedTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedTab(tab.id)}
                className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-sky-500/50 bg-sky-500/20 text-sky-300'
                    : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Example Cards */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {list.map((ex) => {
            const isLoaded = loadedByElement[ex.element] === ex.id;
            return (
              <div
                key={ex.id}
                data-testid={`worked-example-card-${ex.id}`}
                className={`rounded-lg border p-3 transition-colors ${
                  isLoaded
                    ? 'border-sky-500/50 bg-sky-950/20'
                    : 'border-slate-800 bg-slate-950/70 hover:border-slate-700'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-sky-500/20 border border-sky-500/40 px-1.5 py-0.5 font-mono text-xs font-bold text-sky-300">
                        {ex.id}
                      </span>
                      <span className="font-mono text-[10px] text-slate-400">
                        {ex.revision} · solver v{ex.solverVersion}
                      </span>
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                        {ex.stationHint}
                      </span>
                      {isLoaded && (
                        <span className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" /> 已載入 Loaded
                        </span>
                      )}
                    </div>
                    <h3 className="text-xs font-bold text-white">
                      {ex.titleZh} · <span className="font-normal text-slate-300">{ex.titleEn}</span>
                    </h3>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      {ex.summaryZh}
                    </p>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      {ex.summaryEn}
                    </p>
                  </div>

                  <button
                    type="button"
                    data-testid={`open-example-${ex.id}`}
                    onClick={() => handleRequestOpen(ex)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-sky-500/50 bg-sky-500/20 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/30"
                  >
                    <FolderOpen className="h-3.5 w-3.5" /> 開啟 {ex.id} / Open
                  </button>
                </div>

                <div className="mt-2.5 rounded border border-slate-800/80 bg-slate-900/70 px-2.5 py-1.5 text-[11px] text-slate-300">
                  <span className="font-semibold text-emerald-300">獨立驗算基準 Independent Check: </span>
                  <span className="font-mono text-slate-200">{ex.independentRef.metric}</span>
                  <div className="mt-0.5 text-[10px] text-slate-400">
                    {ex.independentRef.formula} · 容差 Tolerance: {ex.independentRef.toleranceDesc}
                  </div>
                </div>

                {ex.singleParamExercise && (
                  <div className="mt-1.5 rounded border border-amber-500/30 bg-amber-950/20 px-2.5 py-1.5 text-[10px] text-amber-200">
                    <span className="font-semibold">只改一項練習 Single-Param Exercise ({ex.singleParamExercise.field}: {ex.singleParamExercise.fromValue} → {ex.singleParamExercise.toValue}): </span>
                    {ex.singleParamExercise.noteZh}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
