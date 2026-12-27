import type { ActiveElement } from '../types/structural';

export const auditSteps = {
  'audit-beam': 'beam.shear.concrete',
  'audit-slab': 'slab.linear.shear',
  'audit-column': 'col.shear',
  'audit-wall': null,
} as const satisfies Record<`audit-${Exclude<ActiveElement, 'staircase' | 'pad-footing' | 'pile-cap' | 'project'>}`, string | null>;
export type AuditExample = keyof typeof auditSteps;
export type RefinementExample = 'slab-uls' | 'column-actions' | 'wall-cantilever' | 'stair-flight' | AuditExample;

export function auditReportUrl(element: ActiveElement) {
  if (element === 'project' || element === 'pad-footing' || element === 'pile-cap') return 'https://github.com/Dicky818/hk-struct-viz#readme';
  if (element === 'staircase') return 'https://github.com/Dicky818/hk-struct-viz/blob/v0.7.0/docs/audits/v0.7.0/staircase.md';
  return `https://github.com/Dicky818/hk-struct-viz/blob/v0.6.1/docs/audits/v0.6.1/${element}.md`;
}

/** A shared calculation always takes precedence over illustrative inputs. */
export function readRefinementExample(search: string, hash: string): RefinementExample | null {
  if (hash.startsWith('#state=')) return null;
  const example = new URLSearchParams(search).get('example');
  if (example && Object.hasOwn(auditSteps, example)) return example as AuditExample;
  return example === 'slab-uls' || example === 'column-actions' || example === 'wall-cantilever' || example === 'stair-flight' ? example : null;
}

export function refinementStep(example: RefinementExample | null, beamFallback: string | null) {
  if (example === 'slab-uls') return 'slab.load';
  if (example === 'column-actions') return 'col.exact.biaxial';
  if (example === 'wall-cantilever' || example === 'stair-flight') return null;
  return example ? auditSteps[example] : beamFallback;
}
