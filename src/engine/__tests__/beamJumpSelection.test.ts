import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { analyzeBeam } from '../beamSolver';
import * as selection from '../beamSectionSelection';
import type { BeamInputs } from '../../types/structural';
const inputs: BeamInputs = JSON.parse(fs.readFileSync(new URL('../../../docs/audits/remediation-w4/station.hkstruct.json', import.meta.url), 'utf8')).inputs;
const adjacent = selection.adjacentBeamSection;
const point = () => analyzeBeam({ ...inputs, pointLoadGk: 60 });
describe('D5 real solved jump-side selection', () => {
  it('one Previous moves center point right to left, Next returns exact right identity', () => {
    const r = point(), right = selection.selectBeamSection(r, 3)!;
    expect(right.sample.V).toBeCloseTo(-30, 8);
    const left = adjacent(r, right, -1)!;
    expect(left.sample.x).toBe(3); expect(left.side).toBe('left');
    expect(left.sample.V).toBeCloseTo(30, 8); expect(left.sample.M).toBeCloseTo(135, 8);
    expect(right.sample.M).toBeCloseTo(135, 8);
    expect(adjacent(r, left, 1)!.stationId).toBe(right.stationId);
    expect(selection.resolveBeamSection(r, 3, left)!.stationId).toBe(left.stationId);
  });
  it('real two-span support has -18.75/+18.75 kN and -11.25 kN·m at x=3', () => {
    const r = analyzeBeam({ ...inputs, supportType: 'continuous', spanCount: 2, spanM: 3, spanLengthsM: [3, 3] });
    const right = selection.selectBeamSection(r, 3)!, left = adjacent(r, right, -1)!;
    expect(left.sample.x).toBe(3); expect(left.side).toBe('left'); expect(right.side).toBe('right');
    expect(left.sample.V).toBeCloseTo(-18.75, 8); expect(right.sample.V).toBeCloseTo(18.75, 8);
    expect(left.sample.M).toBeCloseTo(-11.25, 8); expect(right.sample.M).toBeCloseTo(-11.25, 8);
  });
  it('ordinary QA stations preserve #16/#48, raw values and sample IDs', () => {
    const r = analyzeBeam(inputs);
    expect(selection.selectBeamSection(r, 1.49)!.index).toBe(16);
    expect(selection.selectBeamSection(r, 4.5)!.index).toBe(48);
    expect(selection.selectBeamSection(r, 1.5)!.side).toBe('sample');
    expect(adjacent(r, selection.selectBeamSection(r, 1.5)!, -1)!.sample.x).toBe(1.4);
  });
  it('rejects stale revision, case, index and side without inventing a limit', () => {
    const r = point(), selected = selection.selectBeamSection(r, 3)!;
    expect(selection.resolveBeamSection(point(), 3, selected)).toBeNull();
    expect(selection.resolveBeamSection(r, 3, { ...selected, caseId: 'QA-HALF' })).toBeNull();
    expect(selection.resolveBeamSection(r, 3, { ...selected, index: -1 })).toBeNull();
    expect(selection.resolveBeamSection(r, 3, { ...selected, side: 'left' })).toBeNull();
    const missing = { ...r, stations: r.stations.map(({ side: _side, ...row }) => row) };
    expect(selection.selectBeamSection(missing, 3)!.side).toBe('unavailable');
    expect(selection.beamSideLabel('unavailable')).toContain('Side not provided');
  });
  it('blank and unfinished coordinates never become the left endpoint', () => {
    expect(selection.parseBeamStationCoordinate('')).toBeNull();
    expect(selection.parseBeamStationCoordinate('  ')).toBeNull();
    expect(selection.parseBeamStationCoordinate('-')).toBeNull();
    expect(selection.parseBeamStationCoordinate('0')).toBe(0);
    expect(selection.parseBeamStationCoordinate('3.00')).toBe(3);
  });
  it('missing supplied left limit does not invent one; ends only claim their interior side', () => {
    const r = point();
    expect(selection.selectBeamSection(r, 0)!.side).toBe('right');
    expect(selection.selectBeamSection(r, 6)!.side).toBe('left');
    const missing = { ...r, stations: r.stations.filter(row => !(row.x === 3 && row.side === 'left')) };
    const right = selection.selectBeamSection(missing, 3)!;
    expect(adjacent(missing, right, -1)!.sample.x).toBeLessThan(3);
    expect(missing.stations.some(row => row.x === 3 && row.side === 'left')).toBe(false);
    expect(selection.beamSideAvailability(missing, 3)).toContain('Left side: 未提供 · Not provided');
  });
  it('side metadata is propagated verbatim from the actual source case rows', () => {
    const r = point();
    const source = r.loadCaseResults.find(c => c.id === r.activeLoadCaseId)!;
    r.stations.forEach((row, index) => {
      expect(row.side).toBe(source.stations[index].side);
      for (const key of ['M', 'V', 'N', 'x'] as const) expect(row[key]).toBe(source.stations[index][key]);
    });
  });

});
