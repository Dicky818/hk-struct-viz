import type { TraceableStep } from '../types/structural';

/** Audited Concrete 2013 (2020 Ed.) locators use the official 1-based PDF index.
 * Old records outside that migration keep their original locator: do not invent a printed page. */
export function copPageLabel(step: TraceableStep) {
  const { pdfPage, codeId, section } = step.copSource;
  if (codeId === 'HK-BD-COP-CONC-2013-A2024') {
    return `2024 Amend. p.${pdfPage} · PDF p.${pdfPage}`;
  }
  const verified = codeId === 'BD_CoP_SUC_2013_2020Ed' && (step.stepId.startsWith('beam.') ||
    section === 'Section 6 — ULS Circular Columns' ||
    (step.stepId.startsWith('slab.') && step.sourcePages?.includes(pdfPage - 14)));
  const transferVerified = codeId === 'HK-BD-COP-CONC-2013' && Boolean(step.sourcePages?.includes(pdfPage - 14));
  return verified || transferVerified ? `印刷 / Printed p.${pdfPage - 14} · PDF p.${pdfPage}` : `CoP p.${pdfPage}`;
}
