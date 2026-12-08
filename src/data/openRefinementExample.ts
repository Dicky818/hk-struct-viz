import { makeWallExample, useWallStore } from '../store/useWallStore';
import { makeColumnActionsExample } from './columnActionsExample';
import { makeSlabUlsExample } from './slabUlsExample';
import { readRefinementExample } from './refinementRoute';
import { useBeamStore } from '../store/useBeamStore';
import { useSlabStore } from '../store/useSlabStore';
import { useColumnStore } from '../store/useColumnStore';

/** Initialize the example before React renders. Merely opening it must not save over a user's project. */
export function openRefinementExample(search: string, hash: string) {
  switch (readRefinementExample(search, hash)) {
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
