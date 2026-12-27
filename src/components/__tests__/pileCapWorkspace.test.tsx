import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { DEFAULT_PILE_CAP_INPUTS } from '../../engine/pileCapSolver';
import { usePileCapStore } from '../../store/usePileCapStore';
import { PileCapWorkspace } from '../PileCapWorkspace';

vi.mock('../PileCapVisuals', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../PileCapVisuals')>();
  return {
    ...actual,
    PileCapViewport3D: () => <div data-testid="mock-pile-cap-3d" />,
  };
});

beforeEach(() => {
  usePileCapStore.getState().reset();
});

describe('PileCapWorkspace tri-pane layout, provenance drawer & native A4 sheet', () => {
  it('renders unified tri-pane layout, KPIs, Plan/Truss SVG, Cl. 6.7.3 steps, and native A4 print sheet for PC1', () => {
    const html = renderToStaticMarkup(<PileCapWorkspace version="0.19.0" sha="pc-test" />);
    expect(html).toContain('data-testid="pile-cap-workspace"');
    expect(html).toContain('lg:grid-cols-[325px_1fr_360px]');
    expect(html).toContain('data-testid="pile-cap-kpi-sls"');
    expect(html).toContain('data-testid="pile-cap-kpi-truss"');
    expect(html).toContain('data-testid="pile-cap-kpi-shear"');
    expect(html).toContain('data-testid="pile-cap-plan-truss-svg"');
    expect(html).toContain('data-testid="pile-cap-print-sheet"');
    expect(html).toContain('NOT ASSESSED');
    expect(html).toContain('HKCP-2020 Cl. 6.7.3');
    expect(html).toContain('709.0');
  });

  it('surfaces Fail-Closed BLOCKED alert on both screen and print sheet when tension pile occurs', () => {
    const html = renderToStaticMarkup(
      <PileCapWorkspace
        version="0.19.0"
        sha="pc-test"
        inputsOverride={{
          ...DEFAULT_PILE_CAP_INPUTS,
          gkKN: 600,
          qkKN: 200,
          mxSlsKNm: 1400,
          mxUlsKNm: 1960,
        }}
      />
    );
    expect(html).toContain('data-testid="pile-cap-blocked"');
    expect(html).toContain('ANALYSIS BLOCKED');
    expect(html).toContain('BLOCKED');
  });
});
