import { CheckCircle2, Info, AlertTriangle, XCircle } from 'lucide-react';
import { Ban, HelpCircle } from 'lucide-react';
import type { TraceableStep } from '../types/structural';

type Status = TraceableStep['status'];
const meanings = {
  PASS: { icon: CheckCircle2, color: 'text-emerald-400', zh: '本項符合判據', en: 'Check satisfied' },
  INFO: { icon: Info, color: 'text-sky-400', zh: '資料，非合格判定', en: 'Information only' },
  WARN: { icon: AlertTriangle, color: 'text-amber-400', zh: '需工程師覆核', en: 'Review needed' },
  FAIL: { icon: XCircle, color: 'text-red-400', zh: '未通過本項檢核', en: 'Check failed' },
  NOT_ASSESSED: { icon: HelpCircle, color: 'text-slate-300', zh: '範圍外／尚未完成全面檢核', en: 'Not assessed / partial scope' },
  BLOCKED: { icon: Ban, color: 'text-red-400', zh: '條件不支援或輸入已封鎖', en: 'Blocked / unsupported' },
} as const;

export function StatusMark({ status, compact = false }: { status: Status; compact?: boolean }) {
  const { icon: Icon, color, zh, en } = meanings[status];
  const label = status === 'NOT_ASSESSED' ? 'NOT ASSESSED' : status;
  return <span className={`relative inline-flex items-center gap-1 font-semibold leading-tight ${color} print:text-black`} title={`${status} · ${zh} / ${en}`}>
    <Icon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
    <span className="text-[10px]">{label}</span>
    {compact && <span className="sr-only">{zh} / {en}</span>}
  </span>;
}

export function ProvenanceKey() {
  return <section aria-label="狀態圖例 Status key" className="rounded-lg border border-slate-700 bg-slate-950/55 p-2.5 print:bg-white print:border-slate-400 print:mb-3 print:break-inside-avoid">
    <h3 className="text-xs font-semibold text-slate-200 print:text-black">狀態圖例 <span className="font-normal">Status key</span></h3>
    <dl className="mt-1.5 grid grid-cols-2 gap-x-2 gap-y-1.5">
      {(['PASS', 'INFO', 'WARN', 'FAIL'] as Status[]).map((s) => <div key={s} className="min-w-0">
        <dt><StatusMark status={s} /></dt>
        <dd className="text-[10px] leading-snug text-slate-300 print:text-black">{meanings[s].zh} · {meanings[s].en}</dd>
      </div>)}
    </dl>
  </section>;
}

const concretePdf = 'https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf';
/** This edition has 14 cover / front-matter pages before printed page 1. */
export function ConcretePageLinks({ pages }: { pages?: number[] }) {
  if (!pages?.length) return null;
  return <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-[10.5px]">
    <span>屋宇署原文 · BD original</span>
    {pages.map(p => <a className="underline text-sky-300 hover:text-sky-100 print:text-black" key={p}
      href={`${concretePdf}#page=${p + 14}`} target="_blank" rel="noreferrer">p.{p} (PDF {p + 14})</a>)}
  </div>;
}

/** Split the two publications: DIL has 4 preliminary pages; Concrete has 14. */
export function BeamWeightSources() {
  const docs = 'https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/';
  const refs = [
    ['荷載尺寸 · DIL 2.2.1.1 (p.2)', 'DIL2011e.pdf#page=6'],
    ['容重 · DIL App. A (p.20)', 'DIL2011e.pdf#page=24'],
    ['有效翼緣 · Concrete 5.2.1.2(a) (p.37)', 'CoP_SUC2013e.pdf#page=51'],
    ['荷載分項 · Concrete Table 2.1 (p.11)', 'CoP_SUC2013e.pdf#page=25'],
  ];
  return <nav aria-label="Beam self-weight sources" className="mt-1 flex flex-col items-start gap-1 text-[10.5px]">
    {refs.map(([name, url]) => <a key={url} href={docs + url} target="_blank" rel="noreferrer" className="underline text-sky-300 print:text-black">{name}</a>)}
  </nav>;
}

export const numericalFormulaTitle = '數值模型（非規範原式） · Numerical model, not a code equation';

export function derivedFormulaTitle(kind: TraceableStep['formulaKind']) {
  if (kind === 'geometry-load') return '截面幾何與荷載組合 · Section geometry & load combination';
  return kind === 'numerical' ? numericalFormulaTitle : undefined;
}

/** Effective-depth symbols and nominal-cover definition, verified in the bundled BD PDF. */
export function BeamDepthSources() {
  const refs = [
    ['有效深度符號 · Depth symbols: Cl. 1.5 (p.4)', 4],
    ['名義保護層（包括箍筋） · Cover including links: Cl. 4.2.4.1(a) (p.28)', 28],
  ] as const;
  return <nav aria-label="Effective-depth geometry sources" className="mt-1 flex flex-col items-start gap-1 text-[10.5px]">
    {refs.map(([name, page]) => <a key={page} href={`${concretePdf}#page=${page + 14}`} target="_blank" rel="noreferrer" className="underline text-sky-300 print:text-black">{name}</a>)}
  </nav>;
}
