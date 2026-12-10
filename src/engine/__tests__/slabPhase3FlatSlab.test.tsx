import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import p3Fixtures from '../../../docs/audits/slab-p3-flat-slab/p3-flat-slab-fixtures.json';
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

describe('Phase 3 (D2-SLAB-01) — Flat Slab Column/Drop-Edge Punching & Two-Way Waffle Punching (Pre-Sealed Python Benchmark)', () => {
  it.each(p3Fixtures.cases)('$id matches pre-sealed independent HKCP-2020 Cl. 6.1.5.6–6.1.5.7 & Cl. 6.1.4.4(a) arithmetic', (tc) => {
    const inputs = tc.inputs as SlabInputs;
    const expected = tc.expected;
    const res = analyzeSlab(inputs);

    expect(isSlabShearRelianceHeld(inputs)).toBe(expected.heldInPhase3);
    expect(res.shearRelianceHold).toBeUndefined();

    near(res.nUlsKPa, expected.nUlsKPa);
    expect(res.punching.applicable).toBe(true);
    near(res.punching.hAtColMm, expected.hAtColMm);
    near(res.punching.dEffMm, expected.dAtColMm);
    near(res.punching.AsTopAvgPerM!, expected.AsTopAvgPerM);
    near(res.punching.vcMPa, expected.vcMPa);
    near(res.punching.vrMPa, expected.vrMPa);
    near(res.punching.Veff_kN, expected.Veff_kN);
    near(res.punching.vMaxFaceMPa, expected.vMaxFaceMPa);

    const r1 = res.punching.perimeters[1];
    near(r1.uGrossMm, expected.u1GrossMm);
    near(r1.uOpeningDeductMm, expected.u1OpeningDeductMm);
    near(r1.uEffMm, expected.u1EffMm);
    near(r1.vMPa, expected.v1MPa);
    expect(r1.regime).toBe(expected.ring1Regime);
    near(r1.sumAsvReqMm2, expected.ring1AsvReqMm2);
    expect(r1.status).toBe(expected.ring1Status);

    expect(res.punching.boundaryReview).toBe(expected.boundaryReview);
    expect(res.punching.thicknessUnder200Block).toBe(expected.thicknessUnder200Block);
    expect(res.punching.over2VcFailure).toBe(expected.over2VcFailure);
    expect(res.punching.linksRequired).toBe(expected.linksRequired);
    expect(res.punching.installedLinksVerified).toBe(false);
    expect(res.punching.multiOpeningUnsupported).toBe(expected.multiOpeningUnsupported);
    expect(res.punching.wafflePunchingCutsIntoRibs).toBe(expected.wafflePunchingCutsIntoRibs);
    expect(res.punching.status).toBe(expected.status);

    if (expected.status === 'NOT_ASSESSED') {
      expect(res.overallStatus).toBe('NOT_ASSESSED');
    }

    if (expected.dropEdgeCheck) {
      expect(res.punching.dropEdgeCheck).toBeDefined();
      near(res.punching.dropEdgeCheck!.dSlabMm, expected.dropEdgeCheck.dSlabTopAvgMm);
      near(res.punching.dropEdgeCheck!.AsDropEdgeAvgPerM!, expected.dropEdgeCheck.AsDropEdgeAvgPerM);
      near(res.punching.dropEdgeCheck!.uDropGrossMm!, expected.dropEdgeCheck.uDropGrossMm);
      near(res.punching.dropEdgeCheck!.uDropOpeningDeductMm!, expected.dropEdgeCheck.uDropOpeningDeductMm);
      near(res.punching.dropEdgeCheck!.uDropMm, expected.dropEdgeCheck.uDropEffMm);
      near(res.punching.dropEdgeCheck!.vDropMPa, expected.dropEdgeCheck.vDropMPa);
      near(res.punching.dropEdgeCheck!.vcSlabMPa, expected.dropEdgeCheck.vcSlabMPa);
      expect(res.punching.dropEdgeCheck!.status).toBe(expected.dropEdgeCheck.status);
    }
  });

  it('drop-panel outer perimeter uses ordinary slab TOP depth & explicit outer top steel (not bottom bars or 0.75 * AsTop)', () => {
    const base = p3Fixtures.cases.find((c) => c.id === 'P3-FS-07-drop-panel-outer-top-steel-PASS')!.inputs as SlabInputs;
    const rBase = analyzeSlab(base);
    // Changing bottom bars must NOT change dropEdgeCheck dSlabMm or vcSlabMPa
    const rChangedBot = analyzeSlab({ ...base, barDiaX: 25, barDiaY: 25, barSpacingXmm: 100 });
    near(rChangedBot.punching.dropEdgeCheck!.dSlabMm, rBase.punching.dropEdgeCheck!.dSlabMm);
    near(rChangedBot.punching.dropEdgeCheck!.vcSlabMPa, rBase.punching.dropEdgeCheck!.vcSlabMPa);
    // Changing column top steel must NOT alter drop-edge outer vcSlabMPa (no 0.75 coupling!)
    const rChangedColTop = analyzeSlab({ ...base, topBarDia: 25, topBarSpacingMm: 100 });
    near(rChangedColTop.punching.dropEdgeCheck!.vcSlabMPa, rBase.punching.dropEdgeCheck!.vcSlabMPa);
    // Weakening explicit drop-edge outer top steel MUST lower vcSlabMPa immediately
    const rWeakerDropEdge = analyzeSlab({ ...base, dropEdgeTopBarDia: 10, dropEdgeTopBarSpacingMm: 300 });
    expect(rWeakerDropEdge.punching.dropEdgeCheck!.vcSlabMPa).toBeLessThan(rBase.punching.dropEdgeCheck!.vcSlabMPa);
  });

  it('legacy drop-panel JSON omitting dropEdgeTopBarDia / dropEdgeTopBarSpacingMm fails closed as BLOCKED', () => {
    const base = p3Fixtures.cases.find((c) => c.id === 'P3-FS-07-drop-panel-outer-top-steel-PASS')!.inputs as SlabInputs;
    const legacyMissing = { ...base };
    delete legacyMissing.dropEdgeTopBarDia;
    delete legacyMissing.dropEdgeTopBarSpacingMm;
    expect(invalidSectionGeometry('slab', legacyMissing)).toContain('BLOCKED');
    expect(() => analyzeSlab(legacyMissing)).toThrow(InvalidSectionGeometryError);
  });

  it('flat-slab workspace renders drop-edge steel controls, anchorage confirmation & A4 punching workings without hold', () => {
    const dropCase = p3Fixtures.cases.find((c) => c.id === 'P3-FS-07-drop-panel-outer-top-steel-PASS')!.inputs as SlabInputs;
    useSlabStore.setState({ inputs: dropCase });
    const html = renderToStaticMarkup(<SlabWorkspace lang="zh-HK" version="test" sha="p3" />);
    expect(html).not.toContain('slab-shear-hold-print');
    expect(html).toContain('drop-edge-top-bar-dia');
    expect(html).toContain('slab-top-bar-dia-y');
    expect(html).toContain('slab-shear-anchorage-confirmed');
    expect(html).toContain('data-print-step="slab.punching"');
    expect(html).toContain('data-print-working="punching-top-steel"');
    expect(html).toContain('data-print-working="punching-perimeters"');
    expect(html).toContain('data-print-working="punching-drop-edge"');
  });
});
