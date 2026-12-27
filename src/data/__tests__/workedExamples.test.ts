import { describe, expect, it } from 'vitest';
import {
  ALL_WORKED_EXAMPLES,
  computeExampleDiff,
  findWorkedExampleById,
} from '../workedExamples';
import { useWorkedExampleStore } from '../../store/useWorkedExampleStore';
import { useStairStore } from '../../store/useStairStore';
import { analyzeStair } from '../../engine/stairSolver';
import { analyzeBeam } from '../../engine/beamSolver';
import { analyzeColumn } from '../../engine/columnSolver';
import { analyzeSlab } from '../../engine/slabSolver';
import { analyzeWall } from '../../engine/wallSolver';
import { analyzePadFooting } from '../../engine/padFootingSolver';
import { analyzePileCap } from '../../engine/pileCapSolver';

describe('Single-Source Worked Examples Library (35/35 across 7 RC elements)', () => {
  it('contains exactly 35 unique worked examples (5 per element) with complete metadata', () => {
    expect(ALL_WORKED_EXAMPLES).toHaveLength(35);
    const ids = new Set(ALL_WORKED_EXAMPLES.map((e) => e.id));
    expect(ids.size).toBe(35);
    for (const el of ['beam', 'column', 'slab', 'wall', 'staircase', 'pad-footing', 'pile-cap'] as const) {
      expect(ALL_WORKED_EXAMPLES.filter((e) => e.element === el)).toHaveLength(5);
    }
  });

  it('fixes ST1 errata: finishes=1.0 kPa baseline gives 18.0422 kN/m & 29.2284 kN·m/m, and 1.5 kPa exercise gives 18.7422 kN/m & 30.3624 kN·m/m', () => {
    const st1 = findWorkedExampleById('ST1');
    expect(st1?.element).toBe('staircase');
    if (!st1 || st1.element !== 'staircase') return;
    expect(st1.payload.inputs.finishesKPa).toBe(1.0);
    expect(st1.payload.inputs.imposedKPa).toBe(4.0);

    const baseRes = analyzeStair(st1.payload.inputs);
    expect(baseRes.selfWeightKPa).toBeCloseTo(7.31587, 3);
    expect(baseRes.wULS).toBeCloseTo(18.0422, 3);
    expect(baseRes.maxMoment).toBeCloseTo(29.2284, 3);

    const ex15Res = analyzeStair({ ...st1.payload.inputs, finishesKPa: 1.5 });
    expect(ex15Res.spanM).toBeCloseTo(baseRes.spanM, 6);
    expect(ex15Res.wULS).toBeCloseTo(18.7422, 3);
    expect(ex15Res.maxMoment).toBeCloseTo(30.3624, 3);
  });

  it('loads every one of the 35 examples cleanly into its store, tracks diffs on edit, and restores cleanly', () => {
    const store = useWorkedExampleStore.getState();
    for (const ex of ALL_WORKED_EXAMPLES) {
      const loaded = store.loadExampleById(ex.id);
      expect(loaded?.id).toBe(ex.id);
      expect(useWorkedExampleStore.getState().isElementDirty(ex.element)).toBe(false);
    }

    // Load ST1, modify finishesKPa 1.0 -> 1.5, verify diff & dirty flag, then restore
    store.loadExampleById('ST1');
    useStairStore.getState().update('finishesKPa', 1.5);
    expect(useWorkedExampleStore.getState().isElementDirty('staircase')).toBe(true);
    const diffs = useWorkedExampleStore.getState().getActiveDiffs('staircase');
    expect(diffs.some((d) => d.path === 'inputs.finishesKPa' && d.baseline === '1' && d.current === '1.5')).toBe(true);

    useWorkedExampleStore.getState().restoreExampleForElement('staircase');
    expect(useWorkedExampleStore.getState().isElementDirty('staircase')).toBe(false);
    expect(useStairStore.getState().inputs.finishesKPa).toBe(1.0);
  });

  it('evaluates all 35 examples through their respective solvers without crashing and respects fail-closed gates', () => {
    for (const ex of ALL_WORKED_EXAMPLES) {
      if (ex.element === 'beam') {
        const res = analyzeBeam(ex.payload.inputs);
        expect(res.governingMoment_kNm).toBeGreaterThan(0);
      } else if (ex.element === 'column') {
        const res = analyzeColumn(ex.payload.inputs);
        expect(res.Ag_mm2).toBeGreaterThan(0);
      } else if (ex.element === 'slab') {
        const res = analyzeSlab(ex.payload.inputs);
        expect(res.nUlsKPa).toBeGreaterThan(0);
      } else if (ex.element === 'wall') {
        const res = analyzeWall(ex.payload.inputs);
        if (ex.id === 'WL4') {
          expect(res.valid).toBe(false);
        } else {
          expect(res.valid).toBe(true);
        }
      } else if (ex.element === 'pad-footing') {
        const res = analyzePadFooting(ex.payload.inputs);
        if (ex.id === 'PF4') {
          expect(res.blocked).toBe(true);
        } else {
          expect(res.blocked).toBe(false);
        }
      } else if (ex.element === 'pile-cap') {
        const res = analyzePileCap(ex.payload.inputs);
        if (ex.id === 'PC5') {
          expect(res.blocked).toBe(true);
        } else {
          expect(res.blocked).toBe(false);
        }
      } else {
        const res = analyzeStair(ex.payload.inputs);
        expect(res.valid).toBe(true);
      }
    }
  });

  it('computes clean nested diffs between baseline and modified payloads', () => {
    const diffs = computeExampleDiff(
      { inputs: { finishesKPa: 1.0, widthM: 1.2 } },
      { inputs: { finishesKPa: 1.5, widthM: 1.2 } }
    );
    expect(diffs).toEqual([{ path: 'inputs.finishesKPa', baseline: '1', current: '1.5' }]);
  });
});
