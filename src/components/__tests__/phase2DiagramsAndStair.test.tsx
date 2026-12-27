import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { analyzeBeam } from '../../engine/beamSolver';
import { analyzeSlab } from '../../engine/slabSolver';
import { analyzeColumn } from '../../engine/columnSolver';
import { analyzeStair, DEFAULT_STAIR } from '../../engine/stairSolver';
import { DEFAULT_STAIR_DESIGN_OPTIONS } from '../../engine/stairDesign';
import { useBeamStore } from '../../store/useBeamStore';
import { useSlabStore } from '../../store/useSlabStore';
import { useColumnStore } from '../../store/useColumnStore';
import { ForceDiagrams } from '../ForceDiagrams';
import { SlabAnalysisPanel } from '../SlabAnalysisPanel';
import { InteractionDiagramPanel } from '../InteractionDiagramPanel';
import { StairWorkspace } from '../StairWorkspace';
import { StairVisuals } from '../StairVisuals';

const stairCtx = vi.hoisted(() => ({ state: {} as Record<string, unknown> }));
vi.mock('../../store/useStairStore', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../store/useStairStore')>();
  return { ...actual, useStairStore: () => stairCtx.state };
});

beforeEach(() => {
  stairCtx.state = {
    inputs: { ...DEFAULT_STAIR },
    designOptions: { ...DEFAULT_STAIR_DESIGN_OPTIONS },
    stationRatio: 0.5,
    error: null,
    update: vi.fn(),
    updateDesignOption: vi.fn(),
    setStationRatio: vi.fn(),
    reset: vi.fn(),
  };
});

describe('Phase 2 force diagram readout parity across Beam, Slab, Column, and Staircase', () => {
  it('shows governing demand + capacity/limit with explicit units on Beam BMD, SFD, and AFD headers', () => {
    const inputs = useBeamStore.getState().inputs;
    const result = analyzeBeam(inputs);
    const html = renderToStaticMarkup(
      <ForceDiagrams
        lang="zh-HK"
        inputs={inputs}
        result={result}
        hoverX={null}
        onHoverX={vi.fn()}
        onSelectLoadCase={vi.fn()}
      />
    );
    expect(html).toContain('Cap Mu =');
    expect(html).toContain('data-testid="beam-sfd-header-readout"');
    expect(html).toContain(`Vmax = ${result.maxShear_kN.toFixed(1)} kN`);
    expect(html).toContain(`Vd = ${result.shear.V_crit_kN.toFixed(1)}`);
    expect(html).toContain('Vc =');
    expect(html).toContain('data-testid="beam-afd-header-readout"');
    expect(html).toContain(`Nd = ${result.Nd_kN.toFixed(1)} kN`);
    expect(html).toContain(`Limit 0.1fcuAc = ${result.axialIgnoreLimit_kN.toFixed(0)} kN`);
  });

  it('shows exact Mmax/Vmax with governing steel and v/vc summary on Slab BMD and SFD headers', () => {
    const inputs = { ...useSlabStore.getState().inputs, slabType: 'one-way' as const };
    const result = analyzeSlab(inputs);
    const html = renderToStaticMarkup(
      <SlabAnalysisPanel lang="zh-HK" inputs={inputs} result={result} hoverPosX={null} onHoverPosX={vi.fn()} />
    );
    expect(html).toContain('data-testid="slab-bmd-header-readout"');
    expect(html).toContain('Mmax =');
    expect(html).toContain('As,prov');
    expect(html).toContain('data-testid="slab-sfd-header-readout"');
    expect(html).toContain('Vmax =');
    expect(html).toContain('v/vc =');
  });

  it('shows peak along-height moment/axial/shear magnitudes with kN·m / kN units on Column force strips', () => {
    const inputs = useColumnStore.getState().inputs;
    const result = analyzeColumn(inputs);
    const html = renderToStaticMarkup(
      <InteractionDiagramPanel
        lang="zh-HK"
        inputs={inputs}
        result={result}
        activeTab="forces"
        onChangeTab={vi.fn()}
        onSelectLoadCase={vi.fn()}
      />
    );
    expect(html).toContain('data-testid="column-force-diagrams"');
    expect(html).toContain('Mx,total=');
    expect(html).toContain('(kN·m)');
    expect(html).toContain('N=');
    expect(html).toContain('Vy=');
    expect(html).toContain('(kN)');
  });

  it('shows governing |max| alongside active cut reading on StairVisuals headers', () => {
    const result = analyzeStair(DEFAULT_STAIR);
    const html = renderToStaticMarkup(
      <StairVisuals inputs={DEFAULT_STAIR} result={result} xM={result.spanM * 0.25} onStation={vi.fn()} />
    );
    expect(html).toContain('data-testid="stair-header-mKNm"');
    expect(html).toContain('data-testid="stair-header-vKN"');
    expect(html).toContain('data-testid="stair-header-nKN"');
    expect(html).toContain('|max|');
  });
});

describe('Phase 2 StairWorkspace deep stairDesign.ts integration', () => {
  it('synchronizes Eq. 6.70 monolithic landings into KPI strip, PrintInputs, extended checks, and provenance boundary', () => {
    stairCtx.state.designOptions = {
      ...DEFAULT_STAIR_DESIGN_OPTIONS,
      supportCondition: 'monolithic',
      lowerLandingM: 1.4,
      upperLandingM: 1.6,
    };
    const html = renderToStaticMarkup(<StairWorkspace version="0.18.0" sha="phase2-test" />);
    // l_eff = 3.6 + 0.5*(1.4 + 1.6) = 5.100 m
    expect(html).toContain('5.100 m');
    expect(html).toContain('Eq. 6.70');
    expect(html).toContain('Monolithic Eq. 6.70');
    expect(html).toContain('1.40 / 1.60 m');
    expect(html).toContain('data-testid="stair-extended-design"');
    expect(html).toContain('LOCAL CHECKS:');
    expect(html).toContain('Table 6.3');
    expect(html).toContain('Table 7.3–7.4');
    expect(html).toContain('Cl. 8.4.4');
    expect(html).toContain('No global PASS');
    expect(html).toContain('NOT ASSESSED');
  });

  it('escalates top-right provenance badge to LOCAL FAIL when transverse distribution steel fails', () => {
    stairCtx.state.designOptions = {
      ...DEFAULT_STAIR_DESIGN_OPTIONS,
      transverseDiaMm: 8,
      transverseSpacingMm: 350,
    };
    const html = renderToStaticMarkup(<StairWorkspace version="0.18.0" sha="phase2-test" />);
    expect(html).toContain('LOCAL FAIL');
    expect(html).toContain('LOCAL CHECKS: FAIL');
  });
});
