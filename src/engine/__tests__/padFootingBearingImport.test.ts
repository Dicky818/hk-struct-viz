import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  analyzePadFooting,
  DEFAULT_PAD_FOOTING_INPUTS,
  type PadFootingResult,
} from '../padFootingSolver';
import { initialPadFootingInputs, parsePadFootingProject, usePadFootingStore } from '../../store/usePadFootingStore';
import { exportActiveElementJson, importElementJsonPayload } from '../../utils/elementTransfer';

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
// Synthetic test input, NOT a geotechnical recommendation. Independently checked:
// A=2.4*2.4=5.76 m²; q=900/5.76+24.5*0.55+18*0.4=176.925 kPa.
// ULS net p=1320/5.76; Mx=My=2.4*p*((2.4-0.45)/2)^2/2=261.421875 kNm.
const fixture = (): Record<string, unknown> => ({
  ...clone(DEFAULT_PAD_FOOTING_INPUTS),
  lxM: 2.4, lyM: 2.4, thicknessMm: 550, colCxMm: 450, colCyMm: 450,
  backfillDepthM: 0.4, soilUnitWeightKNm3: 18, includeOverburdenInSls: true,
  nSlsKN: 900, mxSlsKNm: 0, mySlsKNm: 0,
  nUlsKN: 1320, mxUlsKNm: 0, myUlsKNm: 0,
  soilBearingKPa: 250, soilBearingBasis: 'gross',
  soilProvenanceNote: 'SYNTHETIC regression qa only; not a site GI report',
});
const envelope = (inputs: Record<string, unknown>) => ({
  app: 'HKStructViz', schemaVersion: '2.0.0', element: 'pad-footing', inputs,
});

async function importAndSolve(payload: Record<string, unknown>) {
  // Exercise actual JSON decoding, dispatcher, parser, store cloning and solver;
  // do not mock any of these production functions.
  const decoded = JSON.parse(JSON.stringify(payload)) as Record<string, unknown>;
  const activate = vi.fn();
  expect(await importElementJsonPayload(decoded, activate)).toBe(true);
  expect(activate.mock.calls).toEqual([['pad-footing']]);
  return analyzePadFooting(usePadFootingStore.getState().inputs);
}

function expectBlocked(result: PadFootingResult) {
  expect(result.blocked).toBe(true);
  expect(result.blockReasons.map((reason) => reason.code)).toContain('MISSING_SOIL_PROVENANCE');
  expect(result.sls.verdict).toBe('BLOCKED');
  expect(result.verdicts.slsBearing).toBe('BLOCKED');
  expect(result.steps.find((step) => step.id === 'pf.sls.bearing')?.verdict).toBe('BLOCKED');
  expect(result.verdicts.ulsFlexureX).toBe('BLOCKED');
  expect(result.verdicts.ulsPunching).toBe('BLOCKED');
  expect(result.verdicts.settlement).toBe('NOT_ASSESSED');
}

function expectValid(result: PadFootingResult, qa: number, verdict: 'PASS' | 'FAIL', utilization: number) {
  expect(result.blocked).toBe(false);
  expect(result.blockReasons).toEqual([]);
  expect(result.sls.areaM2).toBeCloseTo(5.76, 10);
  expect(result.sls.comparedMaxKPa).toBeCloseTo(176.925, 10);
  expect(result.sls.grossCorners.qMin).toBeCloseTo(176.925, 10);
  expect(result.sls.allowableKPa).toBe(qa);
  expect(result.sls.utilization).toBeCloseTo(utilization, 10);
  expect(result.sls.verdict).toBe(verdict);
  expect(result.verdicts.slsBearing).toBe(verdict);
  expect(result.steps.find((step) => step.id === 'pf.sls.bearing')?.verdict).toBe(verdict);
  expect(result.sls.integralEquilibriumResidualKN).toBeLessThan(1e-9);
  expect(result.uls.flexureX.momentKNm).toBeCloseTo(261.421875, 10);
  expect(result.uls.flexureY.momentKNm).toBeCloseTo(261.421875, 10);
  expect(result.verdicts.settlement).toBe('NOT_ASSESSED');
}

beforeEach(() => usePadFootingStore.getState().reset());
afterEach(() => {
  usePadFootingStore.getState().reset();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('PF bearing JSON incident: real parser → import → store → solver', () => {
  const invalidCases = [
    { name: 'omitted', value: undefined, expected: null },
    { name: 'explicit null', value: null, expected: null },
    { name: 'zero', value: 0, expected: 0 },
    { name: 'negative', value: -10, expected: -10 },
    { name: 'numeric string', value: '250', expected: null },
    { name: 'blank string', value: '', expected: null },
    { name: 'whitespace string', value: '   ', expected: null },
    { name: 'boolean', value: true, expected: null },
    { name: 'object', value: { qa: 250 }, expected: null },
    { name: 'array', value: [250], expected: null },
  ];
  for (const shape of ['wrapped', 'raw'] as const) {
    it.each(invalidCases)(`${shape}: $name is not a usable preset bearing value`, async ({ value, expected }) => {
      const inputs = fixture();
      if (value === undefined) delete inputs.soilBearingKPa;
      else inputs.soilBearingKPa = value;
      const parserPayload = shape === 'wrapped' ? envelope(inputs) : inputs;
      const parsed = parsePadFootingProject(JSON.parse(JSON.stringify(parserPayload)));
      expect(parsed).not.toBeNull();
      expect(parsed?.soilBearingKPa).toBe(expected);
      // Raw parser support is distinct from dispatcher autodetection. Explicit
      // element tagging is required: untagged lxM otherwise dispatches as slab.
      const dispatchPayload = shape === 'wrapped' ? envelope(inputs) : { ...inputs, element: 'pad-footing' };
      const result = await importAndSolve(dispatchPayload);
      expect(usePadFootingStore.getState().inputs.soilBearingKPa).toBe(expected);
      expectBlocked(result);
      expect(result.sls.allowableKPa).toBeNull();
      expect(result.sls.utilization).toBeNull();
      expect(result.sls.comparedMaxKPa).toBeCloseTo(176.925, 10);
    });
  }

  it.each([
    { qa: 250, verdict: 'PASS' as const, utilization: 0.7077 },
    { qa: 300, verdict: 'PASS' as const, utilization: 0.58975 },
    { qa: 100, verdict: 'FAIL' as const, utilization: 1.76925 },
  ])('explicit synthetic qa=$qa survives import and produces $verdict, not preset substitution', async ({ qa, verdict, utilization }) => {
    const result = await importAndSolve(envelope({ ...fixture(), soilBearingKPa: qa }));
    expect(usePadFootingStore.getState().inputs.soilBearingKPa).toBe(qa);
    expect(usePadFootingStore.getState().inputs.soilProvenanceNote).toBe(fixture().soilProvenanceNote);
    expectValid(result, qa, verdict, utilization);
  });

  it.each([
    { qa: 176.94269426942697, utilization: 0.9999, verdict: 'PASS' as const },
    { qa: 176.9073092690731, utilization: 1.0001, verdict: 'FAIL' as const },
  ])('raw utilization=$utilization decides $verdict even when both display 1.00', async ({ qa, utilization, verdict }) => {
    const result = await importAndSolve(envelope({ ...fixture(), soilBearingKPa: qa }));
    expectValid(result, qa, verdict, utilization);
    expect(result.sls.utilization?.toFixed(2)).toBe('1.00');
  });

  it('bounded PASS → missing BLOCKED → low-q FAIL → null BLOCKED → restored PASS has no stale verdicts', async () => {
    expectValid(await importAndSolve(envelope(fixture())), 250, 'PASS', 0.7077);
    const missing = fixture();
    delete missing.soilBearingKPa;
    const omittedResult = await importAndSolve(envelope(missing));
    expect(usePadFootingStore.getState().inputs.soilBearingKPa).toBeNull();
    expectBlocked(omittedResult);
    expect(omittedResult.sls.utilization).toBeNull();
    expectValid(await importAndSolve(envelope({ ...fixture(), soilBearingKPa: 100 })), 100, 'FAIL', 1.76925);
    const nullResult = await importAndSolve(envelope({ ...fixture(), soilBearingKPa: null }));
    expectBlocked(nullResult);
    expect(nullResult.sls.utilization).toBeNull();
    expectValid(await importAndSolve(envelope(fixture())), 250, 'PASS', 0.7077);
  });

  it('actual export → reimport keeps an originally omitted qa explicitly null and BLOCKED', async () => {
    const missing = fixture();
    delete missing.soilBearingKPa;
    expectBlocked(await importAndSolve(envelope(missing)));
    let capturedBlob: Blob | undefined;
    const click = vi.fn();
    vi.stubGlobal('document', { createElement: vi.fn(() => ({ href: '', download: '', click })) });
    vi.spyOn(URL, 'createObjectURL').mockImplementation((blob) => {
      capturedBlob = blob as Blob;
      return 'blob:pf-regression';
    });
    const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    await exportActiveElementJson('pad-footing', 'regression-only');
    expect(click).toHaveBeenCalledTimes(1);
    expect(revoke).toHaveBeenCalledWith('blob:pf-regression');
    expect(capturedBlob).toBeDefined();
    const exported = JSON.parse(await capturedBlob!.text());
    expect(exported.element).toBe('pad-footing');
    expect(exported.inputs).toHaveProperty('soilBearingKPa', null);
    usePadFootingStore.getState().reset(); // Deliberately seed 250 before reopening.
    expectBlocked(await importAndSolve(exported));
    expect(usePadFootingStore.getState().inputs.soilBearingKPa).toBeNull();
  });

  it.each(['omitted', 'empty', 'whitespace'] as const)('valid qa with %s GI source/note must not inherit preset geotechnical provenance', async (kind) => {
    const inputs = fixture();
    if (kind === 'omitted') delete inputs.soilProvenanceNote;
    else inputs.soilProvenanceNote = kind === 'empty' ? '' : '   ';
    const result = await importAndSolve(envelope(inputs));
    const stored = usePadFootingStore.getState().inputs;
    expect(stored.soilBearingKPa).toBe(250);
    expect(stored.soilProvenanceNote.trim()).toBe('');
    expect(stored.soilProvenanceNote).not.toBe(DEFAULT_PAD_FOOTING_INPUTS.soilProvenanceNote);
    expectBlocked(result);
    // Solver can retain a numerical qa; its provenance gate must still block.
    expect(result.sls.allowableKPa).toBe(250);
  });

  it('import does not mutate fresh preset; reset still restores the explicit original example', async () => {
    const frozenPreset = clone(DEFAULT_PAD_FOOTING_INPUTS);
    expect(frozenPreset.soilBearingKPa).toBe(250);
    expect(frozenPreset.soilProvenanceNote).toBe('BD CoP Foundations 2017 Table 2.1 Category 3(b) Dense CDG (GI Verified)');
    expectValid(analyzePadFooting(usePadFootingStore.getState().inputs), 250, 'PASS', 0.7077);
    const missing = fixture();
    delete missing.soilBearingKPa;
    await importAndSolve(envelope(missing));
    expect(DEFAULT_PAD_FOOTING_INPUTS).toEqual(frozenPreset);
    usePadFootingStore.getState().reset();
    expect(usePadFootingStore.getState().inputs).toEqual(frozenPreset);
    expectValid(analyzePadFooting(usePadFootingStore.getState().inputs), 250, 'PASS', 0.7077);
  });
});

const shareHash = (payload: unknown) => `#state=${btoa(encodeURIComponent(JSON.stringify(payload)))}`;

describe('PF share startup uses the same fail-closed parser', () => {
  it.each([
    { name: 'omitted', qa: undefined, expected: null },
    { name: 'null', qa: null, expected: null },
    { name: 'zero', qa: 0, expected: 0 },
    { name: 'negative', qa: -10, expected: -10 },
    { name: 'numeric string', qa: '250', expected: null },
    { name: 'blank', qa: '', expected: null },
  ])('share $name bearing cannot restore the 250 kPa preset', ({ qa, expected }) => {
    const inputs = fixture();
    if (qa === undefined) delete inputs.soilBearingKPa;
    else inputs.soilBearingKPa = qa;
    const restored = initialPadFootingInputs(shareHash(envelope(inputs)));
    expect(restored.soilBearingKPa).toBe(expected);
    usePadFootingStore.getState().setInputs(restored);
    const result = analyzePadFooting(usePadFootingStore.getState().inputs);
    expectBlocked(result);
    expect(result.sls.allowableKPa).toBeNull();
    expect(result.sls.utilization).toBeNull();
  });

  it.each([
    { qa: 250, verdict: 'PASS' as const, utilization: 0.7077 },
    { qa: 100, verdict: 'FAIL' as const, utilization: 1.76925 },
  ])('share restores actual qa=$qa, provenance and $verdict', ({ qa, verdict, utilization }) => {
    const restored = initialPadFootingInputs(shareHash(envelope({ ...fixture(), soilBearingKPa: qa })));
    expect(restored.soilProvenanceNote).toBe(fixture().soilProvenanceNote);
    usePadFootingStore.getState().setInputs(restored);
    expectValid(analyzePadFooting(usePadFootingStore.getState().inputs), qa, verdict, utilization);
  });

  it('share missing GI source/note blocks even with explicit positive qa', () => {
    const inputs = fixture();
    delete inputs.soilProvenanceNote;
    const restored = initialPadFootingInputs(shareHash(envelope(inputs)));
    expect(restored.soilBearingKPa).toBe(250);
    expect(restored.soilProvenanceNote).toBe('');
    expectBlocked(analyzePadFooting(restored));
  });

  it.each([
    '#state=%%%not-base64%%%',
    shareHash({ element: 'pad-footing', inputs: { lxM: 'invalid', lyM: 2.4, thicknessMm: 550 } }),
  ])('corrupt or invalid pad share supplies no geotechnical evidence (%s)', (hash) => {
    const restored = initialPadFootingInputs(hash);
    expect(restored.soilBearingKPa).toBeNull();
    expect(restored.soilProvenanceNote).toBe('');
    expectBlocked(analyzePadFooting(restored));
  });

  it('fresh/no-share and reset retain original preset without shared object mutation', () => {
    const preset = clone(DEFAULT_PAD_FOOTING_INPUTS);
    const fresh = initialPadFootingInputs('');
    expect(fresh).toEqual(preset);
    expectValid(analyzePadFooting(fresh), 250, 'PASS', 0.7077);
    fresh.soilBearingKPa = null;
    fresh.soilProvenanceNote = '';
    usePadFootingStore.getState().setInputs(fresh);
    expect(DEFAULT_PAD_FOOTING_INPUTS).toEqual(preset);
    expect(initialPadFootingInputs('')).toEqual(preset);
    usePadFootingStore.getState().reset();
    expect(usePadFootingStore.getState().inputs).toEqual(preset);
    expectValid(analyzePadFooting(usePadFootingStore.getState().inputs), 250, 'PASS', 0.7077);
  });
});
