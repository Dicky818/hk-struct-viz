import type { ActiveElement } from '../types/structural';

export const auditSteps = {
  'audit-beam': 'beam.shear.concrete',
  'audit-slab': 'slab.linear.shear',
  'audit-column': 'col.shear',
  'audit-wall': null,
} as const satisfies Record<`audit-${ActiveElement}`, string | null>;
export type AuditExample = keyof typeof auditSteps;
export type RefinementExample = 'slab-uls' | 'column-actions' | 'wall-cantilever' | AuditExample;

export function auditReportUrl(element: ActiveElement) {
  return `https://github.com/Dicky818/hk-struct-viz/blob/v0.6.1/docs/audits/v0.6.1/${element}.md`;
}

/** A shared calculation always takes precedence over illustrative inputs. */
export function readRefinementExample(search: string, hash: string): RefinementExample | null {
  if (hash.startsWith('#state=')) return null;
  const example = new URLSearchParams(search).get('example');
  if (example && Object.hasOwn(auditSteps, example)) return example as AuditExample;
  return example === 'slab-uls' || example === 'column-actions' || example === 'wall-cantilever' ? example : null;
}

export function refinementStep(example: RefinementExample | null, beamFallback: string | null) {
  if (example === 'slab-uls') return 'slab.load';
  if (example === 'column-actions') return 'col.exact.biaxial';
  if (example === 'wall-cantilever') return null;
  return example ? auditSteps[example] : beamFallback;
}
