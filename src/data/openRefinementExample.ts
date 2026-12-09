import { makeStairExample, useStairStore } from '../store/useStairStore';
import { makeWallExample, parseWallProject, useWallStore } from '../store/useWallStore';
import { makeColumnActionsExample } from './columnActionsExample';
import { makeSlabUlsExample } from './slabUlsExample';
import { auditSteps, readRefinementExample } from './refinementRoute';
import { useBeamStore } from '../store/useBeamStore';
import { useSlabStore } from '../store/useSlabStore';
import { useColumnStore } from '../store/useColumnStore';
import type { BeamInputs, ColumnInputs } from '../types/structural';
import type { SlabInputs } from '../types/slab';
import beam from './audit061/beam.json';
import slab from './audit061/slab.json';
import column from './audit061/column.json';
import wall from './audit061/wall.json';

/** Synchronous compatibility API for preloaded callers and server-side tests.
 * Browser startup uses bootRefinementExample instead to isolate each case.
 * Merely opening an example must not save over a user's project.
 */
export function openRefinementExample(search: string, hash: string) {
  const example = readRefinementExample(search, hash);
  switch (example) {
    case 'stair-flight':
      useStairStore.setState({ ...makeStairExample(), error:null });
      useBeamStore.setState({activeElement:'staircase'});
      break;
    case 'audit-beam':
      useBeamStore.setState({ inputs: structuredClone(beam.inputs) as BeamInputs, activeElement: 'beam', activePreset: null, selectedStepId: auditSteps[example], hoverX: null });
      break;
    case 'audit-slab':
      useSlabStore.setState({ inputs: structuredClone(slab.inputs) as SlabInputs, activePresetId: null, selectedStepId: auditSteps[example], hoverPosX: null });
      useBeamStore.setState({ activeElement: 'slab' });
      break;
    case 'audit-column':
      useColumnStore.setState({ inputs: structuredClone(column.inputs) as ColumnInputs, activePreset: null, selectedStepId: auditSteps[example], supportError: null });
      useBeamStore.setState({ activeElement: 'column' });
      break;
    case 'audit-wall': {
      const snapshot = parseWallProject(wall);
      if (!snapshot) throw new Error('Invalid bundled wall audit example');
      useWallStore.setState({ ...snapshot, error: null });
      useBeamStore.setState({ activeElement: 'wall' });
      break;
    }
    case 'wall-cantilever':
      useWallStore.setState({ ...makeWallExample(), error: null });
      useBeamStore.setState({ activeElement: 'wall' });
      break;
    case 'slab-uls':
      useSlabStore.setState({ inputs: makeSlabUlsExample(), activePresetId: null, selectedStepId: 'slab.load', hoverPosX: null });
      useBeamStore.setState({ activeElement: 'slab' });
      break;
    case 'column-actions':
      useColumnStore.setState({ inputs: makeColumnActionsExample(), activePreset: null, supportError: null, selectedStepId: 'col.exact.biaxial' });
      useBeamStore.setState({ activeElement: 'column' });
      break;
  }
}
