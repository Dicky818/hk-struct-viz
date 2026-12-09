import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import type { BeamAnalysisResult, BeamInputs } from '../../types/structural';
import { analyzeBeam } from '../beamSolver';
import { isStationClick, selectBeamSection } from '../beamSectionSelection';
const fixture = JSON.parse(fs.readFileSync(new URL('../../../docs/audits/remediation-w4/station.hkstruct.json', import.meta.url), 'utf8'));
const expected = JSON.parse(fs.readFileSync(new URL('../../../docs/audits/remediation-w4/station-expected.json', import.meta.url), 'utf8'));
const result = analyzeBeam(fixture.inputs as BeamInputs);
describe('W4 nearest solved sample independent fixture', () => {
  for (const e of expected.stations) it(`actions and centered world position at ${e.x}m`, () => {
    const s = selectBeamSection(result, e.x)!;
    expect(s.sample.x).toBe(e.x);
    for (const key of ['M','V','N'] as const) expect(Math.abs(s.sample[key]-e[key])).toBeLessThan(expected.rawTolerance);
    expect(s.worldX).toBe(e.worldX);
    expect(s.sample).toBe(result.stations[s.index]);
  });
  it('snaps arbitrary coordinate to same physical sample, not continuous cut with snapped actions', () => {
    const s = selectBeamSection(result, 1.49)!;
    expect(s.sample.x).toBe(1.5); expect(s.worldX).toBe(-1.5);
  });
  it('clamps endpoints', () => {
    expect(selectBeamSection(result,-10)!.sample.x).toBe(0);
    expect(selectBeamSection(result,100)!.sample.x).toBe(6);
  });
  it('null, nonfinite, empty clear section', () => {
    expect(selectBeamSection(result,null)).toBeNull();expect(selectBeamSection(result,NaN)).toBeNull();
    expect(selectBeamSection({...result,stations:[]},1)).toBeNull();
  });
  it('same solver object shares revision, new solver run changes identity', () => {
    expect(selectBeamSection(result,1.5)!.stationId).toBe(selectBeamSection(result,1.49)!.stationId);
    expect(selectBeamSection(analyzeBeam(fixture.inputs),1.5)!.revision).not.toBe(selectBeamSection(result,1.5)!.revision);
  });
  it('case switch reads actual same-case actions, not design envelope', () => {
    const r = analyzeBeam({...fixture.inputs,activeLoadCaseId:'QA-HALF'});
    const s = selectBeamSection(r,1.5)!;
    expect(s.caseId).toBe('QA-HALF');expect(s.sample.M).toBe(16.875);expect(s.sample.V).toBe(7.5);expect(s.sample.N).toBe(-100);
    expect(s.sample.M_envMax).toBe(33.75);
  });
  it('geometry revision changes mapping and actions', () => {
    const r = analyzeBeam({...fixture.inputs,spanM:3,spanLengthsM:[3]});
    const s = selectBeamSection(r,.75)!;expect(s.sample.M).toBe(8.4375);expect(s.sample.V).toBe(7.5);expect(s.worldX).toBe(-.75);
  });
  it('ties choose rightmost; synthetic jump exact right and either open side remain distinct', () => {
    const make = (x:number,V:number) => ({...result.stations[0],x,V});
    const r = {...result,totalLengthM:6,stations:[make(0,30),make(3,15),make(3,-15),make(6,-30)]} as BeamAnalysisResult;
    expect(selectBeamSection(r,1.5)!.index).toBe(2);
    expect(selectBeamSection(r,3)!.sample.V).toBe(-15);
    // An available left-limit sample is selected strictly to the left; no invented value.
    const rr = {...r,stations:[make(0,30),make(2.999,15),make(3,-15),make(6,-30)]};
    expect(selectBeamSection(rr,2.999)!.sample.V).toBe(15);
    expect(selectBeamSection(rr,3)!.sample.V).toBe(-15);
  });
  it('click/drag threshold includes return-to-origin max travel', () => {
    expect(isStationClick(0)).toBe(true);expect(isStationClick(5)).toBe(true);expect(isStationClick(5.001)).toBe(false);expect(isStationClick(70)).toBe(false);
  });
});
