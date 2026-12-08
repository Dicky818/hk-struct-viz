import type { TraceableStep } from '../types/structural';

/** Audited Concrete 2013 (2020 Ed.) locators use the official 1-based PDF index.
 * Old records outside that migration keep their original locator: do not invent a printed page. */
export function copPageLabel(step: TraceableStep) {
  const { pdfPage, codeId, section } = step.copSource;
  const verified = codeId === 'BD_CoP_SUC_2013_2020Ed' && (step.stepId.startsWith('beam.') ||
    section === 'Section 6 — ULS Circular Columns' ||
    (step.stepId.startsWith('slab.') && step.sourcePages?.includes(pdfPage - 14)));
  return verified ? `印刷 / Printed p.${pdfPage - 14} · PDF p.${pdfPage}` : `CoP p.${pdfPage}`;
}
