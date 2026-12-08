import { afterEach, describe, expect, it } from 'vitest';
import { copPageLabel } from '../copPageLabel';
import type { TraceableStep } from '../../types/structural';
import { openRefinementExample } from '../openRefinementExample';
import { auditSteps, auditReportUrl, readRefinementExample, refinementStep } from '../refinementRoute';
import { useBeamStore } from '../../store/useBeamStore';
import { useColumnStore } from '../../store/useColumnStore';
import { useSlabStore } from '../../store/useSlabStore';
import { useWallStore } from '../../store/useWallStore';
import beam from '../audit061/beam.json';
import slab from '../audit061/slab.json';
import column from '../audit061/column.json';
import wall from '../audit061/wall.json';

const fixtures = { beam, slab, column, wall };
const stores = { beam: useBeamStore, slab: useSlabStore, column: useColumnStore, wall: useWallStore };
const original = {beam: useBeamStore.getState(), slab: useSlabStore.getState(), column: useColumnStore.getState(), wall: useWallStore.getState()};
afterEach(() => {
  useBeamStore.setState(original.beam, true); useColumnStore.setState(original.column, true);
  useSlabStore.setState(original.slab, true); useWallStore.setState(original.wall, true);
});
describe('v0.6.1 publicly reproducible audit links', () => {
  for (const element of ['beam', 'slab', 'column', 'wall'] as const) {
    const route = `audit-${element}` as const;
    const query = `?example=${route}`;
    it(`loads the complete ${element} snapshot; repeated opens do not reuse mutable inputs`, () => {
      expect(readRefinementExample(query, '')).toBe(route);
      expect(refinementStep(route, null)).toBe(auditSteps[route]);
      openRefinementExample(query, '');
      expect(useBeamStore.getState().activeElement).toBe(element);
      const first = stores[element].getState().inputs;
      expect(first).toEqual(fixtures[element].inputs);
      expect(first).not.toBe(fixtures[element].inputs);
      if (element === 'wall') expect(useWallStore.getState()).toMatchObject({bars: wall.bars, stationM: wall.stationM, error: null});
      else expect(stores[element].getState().selectedStepId).toBe(auditSteps[route]);
      openRefinementExample(query, '');
      expect(stores[element].getState().inputs).not.toBe(first);
      expect(auditReportUrl(element)).toMatch(`/v0.6.1/docs/audits/v0.6.1/${element}.md`);
    });
    it(`does not replace a shared project with the ${element} audit`, () => {
      openRefinementExample(query, '#state=share');
      for (const k of ['beam', 'slab', 'column', 'wall'] as const) expect(stores[k].getState()).toBe(original[k]);
    });
  }
});

it('reports audited printed and PDF indexes without interpreting an unverified legacy locator', () => {
  const step = (stepId: string, pdfPage: number, section = '', sourcePages?: number[]) => ({stepId, sourcePages, copSource: { codeId: 'BD_CoP_SUC_2013_2020Ed', pdfPage, section }} as TraceableStep);
  expect(copPageLabel(step('beam.shear.concrete', 63))).toContain('Printed p.49 · PDF p.63');
  expect(copPageLabel(step('slab.linear.shear', 74, '', [48,49,60,140]))).toContain('Printed p.60 · PDF p.74');
  expect(copPageLabel(step('col.shear', 99, 'Section 6 — ULS Circular Columns'))).toContain('Printed p.85 · PDF p.99');
  expect(copPageLabel(step('col.legacy', 84))).toBe('CoP p.84');
});
