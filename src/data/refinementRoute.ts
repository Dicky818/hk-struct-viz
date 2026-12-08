export type RefinementExample = 'slab-uls' | 'column-actions';

/** A shared calculation always takes precedence over illustrative inputs. */
export function readRefinementExample(search: string, hash: string): RefinementExample | null {
  if (hash.startsWith('#state=')) return null;
  const example = new URLSearchParams(search).get('example');
  return example === 'slab-uls' || example === 'column-actions' ? example : null;
}
