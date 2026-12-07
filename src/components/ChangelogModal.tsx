import { X, GitCommitHorizontal, PlusCircle, Sparkles, Wrench, Trash2, ShieldAlert } from 'lucide-react';
import changelogData from '../data/changelog.json';
import type { ChangelogEntry, Language } from '../types/structural';
import { UI_STRINGS } from '../i18n/translations';

interface ChangelogModalProps {
  lang: Language;
  open: boolean;
  onClose: () => void;
  gitSha: string;
}

const entries = changelogData as ChangelogEntry[];

export function ChangelogModal({ lang, open, onClose, gitSha }: ChangelogModalProps) {
  if (!open) return null;
  const t = UI_STRINGS[lang];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
              <GitCommitHorizontal className="h-5 w-5 text-violet-400" />
              {t.clTitle}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {t.clSubtitlePrefix} <code className="text-violet-300">src/data/changelog.json</code> · {t.clBuildHash} <code className="text-sky-300">{gitSha}</code>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
            aria-label={t.clCloseLabel}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {entries.map((entry, idx) => (
            <article
              key={entry.version}
              className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-violet-500/20 border border-violet-500/40 px-2.5 py-0.5 text-sm font-mono font-bold text-violet-300">
                    v{entry.version}
                  </span>
                  {idx === 0 && (
                    <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                      CURRENT
                    </span>
                  )}
                  {entry.calculationImpact && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 border border-amber-500/30 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                      <ShieldAlert className="h-3 w-3" /> {t.clCopImpact}
                    </span>
                  )}
                </div>
                <span className="text-xs font-mono text-slate-400">{entry.releaseDate}</span>
              </div>

              <p className="text-sm text-slate-200 leading-relaxed">{entry.summary}</p>
              <div className="text-[11px] text-slate-400">
                {t.clCopBaseline}{entry.copBaseline}
              </div>

              <div className="space-y-2.5 pt-1 text-xs">
                {entry.added.length > 0 && (
                  <div className="space-y-1">
                    <div className="font-semibold text-emerald-400 flex items-center gap-1.5">
                      <PlusCircle className="h-3.5 w-3.5" /> {t.clAdded}
                    </div>
                    <ul className="list-disc pl-5 space-y-1 text-slate-300">
                      {entry.added.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {entry.changed.length > 0 && (
                  <div className="space-y-1">
                    <div className="font-semibold text-sky-400 flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5" /> {t.clChanged}
                    </div>
                    <ul className="list-disc pl-5 space-y-1 text-slate-300">
                      {entry.changed.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {entry.fixed.length > 0 && (
                  <div className="space-y-1">
                    <div className="font-semibold text-amber-400 flex items-center gap-1.5">
                      <Wrench className="h-3.5 w-3.5" /> {t.clFixed}
                    </div>
                    <ul className="list-disc pl-5 space-y-1 text-slate-300">
                      {entry.fixed.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {entry.removed.length > 0 && (
                  <div className="space-y-1">
                    <div className="font-semibold text-rose-400 flex items-center gap-1.5">
                      <Trash2 className="h-3.5 w-3.5" /> {t.clRemoved}
                    </div>
                    <ul className="list-disc pl-5 space-y-1 text-slate-300">
                      {entry.removed.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
