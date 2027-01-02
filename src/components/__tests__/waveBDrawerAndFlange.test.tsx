import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { analyzeBeam, calcEffectiveFlangeWidthHK2013, HK_BEAM_PRESETS } from '../../engine/beamSolver';
import { BeamFlangePanel } from '../BeamFlangePanel';
import { BeamWorkspace } from '../BeamWorkspace';
import { PadFootingWorkspace } from '../PadFootingWorkspace';
import { PileCapWorkspace } from '../PileCapWorkspace';
import { WallWorkspace } from '../WallWorkspace';
import { StairWorkspace } from '../StairWorkspace';
import { UnifiedCopDrawer, type UnifiedCopStep } from '../UnifiedCopDrawer';

vi.mock('../PadFootingVisuals', () => ({
  PadFootingViewport3D: () => <div data-testid="mock-pf-3d" />,
  PadFootingPlanHeatmapSVG: () => <div data-testid="mock-pf-2d" />,
}));
vi.mock('../PileCapVisuals', () => ({
  PileCapViewport3D: () => <div data-testid="mock-pc-3d" />,
  PileCapPlanAndTrussSVG: () => <div data-testid="mock-pc-2d" />,
}));
vi.mock('../WallVisuals', () => ({
  WallVisuals: () => <div data-testid="mock-wall-visuals" />,
}));
vi.mock('../StairVisuals', () => ({
  StairVisuals: () => <div data-testid="mock-stair-visuals" />,
}));

describe('Wave B: UnifiedCoP Drawer, Concise Beam Flange Panel & PolyU CSE30310 Detailing/SLS', () => {
  it('UnifiedCopDrawer renders Expand-All control, category filter pills, direct BD PDF links, and progressive disclosure', () => {
    const steps: UnifiedCopStep[] = [
      {
        stepId: 'demo.flex',
        category: 'FLEXURE',
        title: '抗彎設計',
        titleEn: 'Flexural Design',
        valueText: 'As = 1256 mm²',
        status: 'PASS',
        formulaLatex: 'K = \\frac{M}{b d^2 f_{cu}}',
        substitutionLatex: 'K = 0.085 \\le 0.156',
        codeChipLabel: 'Cl. 6.1.2.4 · PDF p. 69',
        codeChipUrl: 'https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=69',
        detailContent: <p>Detailed guard note</p>,
      },
      {
        stepId: 'demo.shear',
        category: 'SHEAR',
        title: '抗剪檢核',
        valueText: 'v = 1.12 MPa',
        status: 'PASS',
        formulaLatex: 'v = \\frac{V}{b_v d}',
        codeChipLabel: 'Cl. 6.1.2.5 · Table 6.3',
      },
      {
        stepId: 'demo.defl',
        category: 'DEFLECTION',
        title: '撓度跨厚比',
        valueText: 'L/d = 14.5',
        status: 'PASS',
        codeChipLabel: 'Cl. 7.3.4 · Table 7.3',
      },
      {
        stepId: 'demo.cover',
        category: 'DETAILING',
        title: '保護層檢核',
        valueText: 'c = 35 mm',
        status: 'PASS',
        codeChipLabel: 'Table 4.2 · PDF p. 43',
      },
    ];

    const html = renderToStaticMarkup(
      <UnifiedCopDrawer
        titleZh="屋宇署 CoP 公式溯源"
        titleEn="Demo Provenance"
        subtitle="HKCP-2020"
        badgeLabel="PASS"
        badgeTone="PASS"
        steps={steps}
        selectedStepId="demo.flex"
        onSelectStep={() => {}}
      />
    );

    expect(html).toContain('data-testid="cop-toggle-expand-all"');
    expect(html).toContain('role="tablist"');
    expect(html).toContain('CoP_SUC2013e.pdf#page=69');
    expect(html).toContain('Detailed guard note');
    expect(html).toContain('aria-expanded="true"');
  });

  it('BeamFlangePanel renders live T-Beam and L-Beam SVG schematics and 3-candidate comparison cards', () => {
    const tInputs = {
      ...HK_BEAM_PRESETS.residential.inputs,
      sectionType: 't-beam' as const,
      flangeWidthMode: 'auto' as const,
      flangeThicknessMm: 150,
      slabClearDistMm: 2400,
    };
    const tResult = analyzeBeam(tInputs);
    const tFlange = calcEffectiveFlangeWidthHK2013({
      sectionType: 't-beam',
      bwMm: tInputs.widthMm,
      flangeWidthMode: 'auto',
      manualFlangeWidthMm: 1500,
      slabClearDistMm: 2400,
      govSpanM: Math.max(...tResult.spanLengthsM),
      leftSupport: tResult.leftSupport,
      rightSupport: tResult.rightSupport,
      spanCount: tResult.spanCount,
    });

    const tHtml = renderToStaticMarkup(
      <BeamFlangePanel sectionType="t-beam" inputs={tInputs} result={tResult} flange={tFlange} onChange={() => {}} />
    );
    expect(tHtml).toContain('data-testid="beam-flange-schematic-svg"');
    expect(tHtml).toContain('data-testid="beam-flange-candidates"');
    expect(tHtml).toContain('★ 主控 Min');
    expect(tHtml).toContain('0.2bi + 0.1lpi');

    const lInputs = { ...tInputs, sectionType: 'l-beam' as const };
    const lResult = analyzeBeam(lInputs);
    const lFlange = calcEffectiveFlangeWidthHK2013({
      sectionType: 'l-beam',
      bwMm: lInputs.widthMm,
      flangeWidthMode: 'auto',
      manualFlangeWidthMm: 1500,
      slabClearDistMm: 2400,
      govSpanM: Math.max(...lResult.spanLengthsM),
      leftSupport: lResult.leftSupport,
      rightSupport: lResult.rightSupport,
      spanCount: lResult.spanCount,
    });
    const lHtml = renderToStaticMarkup(
      <BeamFlangePanel sectionType="l-beam" inputs={lInputs} result={lResult} flange={lFlange} onChange={() => {}} />
    );
    expect(lHtml).toContain('L-Beam effective flange schematic');
    expect(lHtml).toContain('1×');
  });

  it('BeamWorkspace integrates live Table 4.2 cover, Table 8.3-8.4 anchorage/lap, and Eq. 7.1 crack width checks', () => {
    const html = renderToStaticMarkup(<BeamWorkspace lang="zh-HK" version="0.21.0" sha="wave-b" />);
    expect(html).toContain('data-testid="beam-detailing-panel"');
    expect(html).toContain('data-testid="beam-exposure-select"');
    expect(html).toContain('data-testid="beam-lap-select"');
    expect(html).toContain('id="trace-beam.detailing.cover"');
    expect(html).toContain('id="trace-beam.detailing.anchorage"');
    expect(html).toContain('id="trace-beam.sls.crack"');
    expect(html).toContain('Table 4.2');
    expect(html).toContain('Cl. 8.4.4 &amp; 8.7.3');
    expect(html).toContain('Eq. 7.1');
  });

  it('All migrated workspaces (PadFooting, PileCap, Wall, Staircase) share UnifiedCopDrawer and Wall renders visuals once', () => {
    const pfHtml = renderToStaticMarkup(<PadFootingWorkspace version="0.21.0" sha="wave-b" />);
    expect(pfHtml).toContain('data-testid="cop-toggle-expand-all"');
    expect(pfHtml).toContain('Pad Footing Provenance');

    const pcHtml = renderToStaticMarkup(<PileCapWorkspace version="0.21.0" sha="wave-b" />);
    expect(pcHtml).toContain('data-testid="cop-toggle-expand-all"');
    expect(pcHtml).toContain('Pile Cap Provenance');

    const wallHtml = renderToStaticMarkup(<WallWorkspace version="0.21.0" sha="wave-b" />);
    expect(wallHtml).toContain('data-testid="cop-toggle-expand-all"');
    expect(wallHtml).toContain('Wall Provenance');
    // Regression guard: WallWorkspace previously rendered WallVisuals twice by mistake
    expect(wallHtml.match(/data-testid="mock-wall-visuals"/g)?.length).toBe(1);

    const stairHtml = renderToStaticMarkup(<StairWorkspace version="0.21.0" sha="wave-b" />);
    expect(stairHtml).toContain('data-testid="cop-toggle-expand-all"');
    expect(stairHtml).toContain('Stair Provenance');
  });
});
