import { auditSteps, readRefinementExample } from './refinementRoute';
import type { BeamInputs, ColumnInputs } from '../types/structural';
import type { SlabInputs } from '../types/slab';

/** Browser boot path. Ordinary/shared URLs import no example payloads or stores.
 * Await before mounting React so illustrative state cannot race the workspace.
 * openRefinementExample remains the synchronous compatibility API for callers
 * that already load every example (including existing server-side tests).
 */
export async function bootRefinementExample(search: string, hash: string): Promise<void> {
  const example = readRefinementExample(search, hash);
  if (!example) return;
  const { useBeamStore } = await import('../store/useBeamStore');
  switch (example) {
    case 'audit-beam': {
      const { default: beam } = await import('./audit061/beam.json');
      useBeamStore.setState({ inputs: structuredClone(beam.inputs) as BeamInputs, activeElement: 'beam', activePreset: null, selectedStepId: auditSteps[example], hoverX: null });
      break;
    }
    case 'audit-slab': {
      const [{ useSlabStore }, { default: slab }] = await Promise.all([
        import('../store/useSlabStore'), import('./audit061/slab.json'),
      ]);
      useSlabStore.setState({ inputs: structuredClone(slab.inputs) as SlabInputs, activePresetId: null, selectedStepId: auditSteps[example], hoverPosX: null });
      useBeamStore.setState({ activeElement: 'slab' });
      break;
    }
    case 'audit-column': {
      const [{ useColumnStore }, { default: column }] = await Promise.all([
        import('../store/useColumnStore'), import('./audit061/column.json'),
      ]);
      useColumnStore.setState({ inputs: structuredClone(column.inputs) as ColumnInputs, activePreset: null, selectedStepId: auditSteps[example], supportError: null });
      useBeamStore.setState({ activeElement: 'column' });
      break;
    }
    case 'audit-wall': {
      const [{ useWallStore, parseWallProject }, { default: wall }] = await Promise.all([
        import('../store/useWallStore'), import('./audit061/wall.json'),
      ]);
      const snapshot = parseWallProject(wall);
      if (!snapshot) throw new Error('Invalid bundled wall audit example');
      useWallStore.setState({ ...snapshot, error: null });
      useBeamStore.setState({ activeElement: 'wall' });
      break;
    }
    case 'stair-flight': {
      const { useStairStore, makeStairExample } = await import('../store/useStairStore');
      useStairStore.setState({ ...makeStairExample(), error: null });
      useBeamStore.setState({ activeElement: 'staircase' });
      break;
    }
    case 'wall-cantilever': {
      const { useWallStore, makeWallExample } = await import('../store/useWallStore');
      useWallStore.setState({ ...makeWallExample(), error: null });
      useBeamStore.setState({ activeElement: 'wall' });
      break;
    }
    case 'slab-uls': {
      const [{ useSlabStore }, { makeSlabUlsExample }] = await Promise.all([
        import('../store/useSlabStore'), import('./slabUlsExample'),
      ]);
      useSlabStore.setState({ inputs: makeSlabUlsExample(), activePresetId: null, selectedStepId: 'slab.load', hoverPosX: null });
      useBeamStore.setState({ activeElement: 'slab' });
      break;
    }
    case 'column-actions': {
      const [{ useColumnStore }, { makeColumnActionsExample }] = await Promise.all([
        import('../store/useColumnStore'), import('./columnActionsExample'),
      ]);
      useColumnStore.setState({ inputs: makeColumnActionsExample(), activePreset: null, supportError: null, selectedStepId: 'col.exact.biaxial' });
      useBeamStore.setState({ activeElement: 'column' });
      break;
    }
  }
}
