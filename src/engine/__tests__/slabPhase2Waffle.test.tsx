import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import p2Fixtures from '../../../docs/audits/slab-p2-waffle/p2-waffle-fixtures.json';
import { analyzeSlab } from '../slabSolver';
import { invalidSectionGeometry, InvalidSectionGeometryError } from '../geometryValidation';
import { isSlabShearRelianceHeld } from '../slabShearReliance';
import { SlabWorkspace } from '../../components/SlabWorkspace';
import { useSlabStore } from '../../store/useSlabStore';
import type { SlabInputs } from '../../types/slab';

vi.mock('../../store/useSlabStore', async importOriginal => {
  const actual = await importOriginal<typeof import('../../store/useSlabStore')>();
  const hook = Object.assign(
    (selector: (state: ReturnType<typeof actual.useSlabStore.getState>) => unknown) =>
      selector(actual.useSlabStore.getState()),
    actual.useSlabStore
  );
  return { ...actual, useSlabStore: hook };
});

const near = (actual: number, expected: number) => expect(actual).toBeCloseTo(expected, 10);

describe('Phase 2 (D2-SLAB-01) — Ribbed / Waffle Solid-Head Rib Shear (Pre-Sealed Python Benchmark)', () => {
  it.each(p2Fixtures.cases)('$id matches pre-sealed independent HKCP-2020 Cl. 6.1.4.4 arithmetic', (tc) => {
    const inputs = tc.inputs as SlabInputs;
    const expected = tc.expected;
    const res = analyzeSlab(inputs);

    // Phase 3 lifted the product-wide D2-SLAB-01 hold for two-way waffle punching while preserving all Phase 2 rib shear values.
    expect(isSlabShearRelianceHeld(inputs)).toBe(false);
    expect(res.shearRelianceHold).toBeUndefined();

    near(res.nUlsKPa, expected.nUlsKPa);
    expect(res.waffle.applicable).toBe(true);
    expect(res.waffle.ribTensionFace).toBe('top');
    expect(res.waffle.ribTopSteelSource).toBe(expected.ribTopSteelSource);

    near(res.waffle.ribDEffMm!, expected.dTopMm);
    near(res.waffle.AsRibTopMm2!, expected.AsRibTopMm2);
    near(res.waffle.ribShearKN, expected.ribShearKN);
    near(res.waffle.ribShearStressMPa, expected.ribShearStressMPa);
    near(res.waffle.ribVcMPa, expected.ribVcMPa);
    near(res.waffle.ribVcWithLinksMPa!, expected.ribVcWithLinksMPa);
    near(res.waffle.vrMPa!, expected.vrMPa);

    expect(res.waffle.ribShearRegime).toBe(expected.regime);
    expect(res.waffle.ribShearStatus).toBe(expected.ribShearStatus);
    expect(res.waffle.ribBoundaryReview).toBe(expected.boundaryReview);
    near(res.waffle.minSolidHeadForU1Mm!, expected.minSolidHeadForU1Mm);
    expect(res.waffle.punchingCutsIntoRibs).toBe(expected.punchingCutsIntoRibs);

    // KPI shear fields must align directly with waffle rib shear (no contradictory legacy solid-slab values)
    near(res.slabShearStressMPa, expected.ribShearStressMPa);
    near(res.slabVcMPa, expected.ribVcMPa);
    expect(res.slabShearStatus).toBe(expected.ribShearStatus);
  });

  it('changing mid-span bottom rib bars does NOT alter solid-head hogging rib shear v or vc; changing top steel DOES', () => {
    const base = p2Fixtures.cases[0].inputs as SlabInputs;
    const rBase = analyzeSlab(base);
    const rChangedBot = analyzeSlab({ ...base, barDiaX: 10, waffleBarsPerRib: 1 });
    const rWeakerTop = analyzeSlab({ ...base, topBarDia: 10, topBarSpacingMm: 350 });

    near(rChangedBot.waffle.ribShearStressMPa, rBase.waffle.ribShearStressMPa);
    near(rChangedBot.waffle.ribVcMPa, rBase.waffle.ribVcMPa);
    expect(rWeakerTop.waffle.ribVcMPa).toBeLessThan(rBase.waffle.ribVcMPa);
  });

  it('fail-closed geometry validation blocks impossible waffle dimensions instead of silent coercion', () => {
    const base = p2Fixtures.cases[0].inputs as SlabInputs;
    const badSpacing: SlabInputs = { ...base, ribSpacingMm: 150, ribWidthMm: 175 };
    expect(invalidSectionGeometry('slab', badSpacing)).toContain('BLOCKED');
    expect(() => analyzeSlab(badSpacing)).toThrow(InvalidSectionGeometryError);

    const badTopping: SlabInputs = { ...base, toppingMm: 450 };
    expect(invalidSectionGeometry('slab', badTopping)).toContain('BLOCKED');
    expect(() => analyzeSlab(badTopping)).toThrow(InvalidSectionGeometryError);

    const badTopBars: SlabInputs = { ...base, waffleTopBarsPerRib: 0 };
    expect(invalidSectionGeometry('slab', badTopBars)).toContain('BLOCKED');
    expect(() => analyzeSlab(badTopBars)).toThrow(InvalidSectionGeometryError);
  });

  it('one-way ribbed and two-way waffle workspaces render without D2-SLAB-01 product hold; u1 cutting into ribs is NOT_ASSESSED', () => {
    const owRib = p2Fixtures.cases[0].inputs as SlabInputs;
    useSlabStore.setState({ inputs: owRib });
    const html = renderToStaticMarkup(<SlabWorkspace lang="zh-HK" version="test" sha="p2" />);
    expect(html).not.toContain('slab-shear-hold-print');
    expect(html).toContain('slab-shear-anchorage-confirmed');
    expect(html).toContain('waffle-top-bars-mode-toggle');
    expect(html).toContain('data-print-step="slab.waffle.geom"');
    expect(html).toContain('data-print-working="waffle-hogging-steel"');
    expect(html).toContain('data-print-working="waffle-rib-shear-check"');

    // Two-way waffle whose 1.5d perimeter cuts into ribs is now explicitly NOT_ASSESSED under Cl. 6.1.4.4(a) (no false PASS).
    const twWaffle = p2Fixtures.cases.find((c) => c.id === 'P2-WAF-07-two-way-u1-cuts-into-ribs-HELD')!.inputs as SlabInputs;
    const twRes = analyzeSlab(twWaffle);
    expect(twRes.punching.wafflePunchingCutsIntoRibs).toBe(true);
    expect(twRes.punching.status).toBe('NOT_ASSESSED');
    expect(twRes.overallStatus).toBe('NOT_ASSESSED');
    useSlabStore.setState({ inputs: twWaffle });
    const twHtml = renderToStaticMarkup(<SlabWorkspace lang="zh-HK" version="test" sha="p2" />);
    expect(twHtml).not.toContain('slab-shear-hold-print');
    expect(twHtml).toContain('NOT ASSESSED');
  });
});
