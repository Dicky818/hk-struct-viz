import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import fs from 'node:fs';
import path from 'node:path';
import katex from 'katex';
import { version as APP_VERSION } from '../../../package.json';
import textbookRaw from '../../data/textbookData.json';
import snapshotRaw from '../../data/workedExamples.snapshot.json';
import type { TextbookData, TextbookDiagramId } from '../../data/textbookTypes';
import { analyzeBeam } from '../../engine/beamSolver';
import { OnlineTextbookReader } from '../OnlineTextbookReader';
import { TextbookDiagram } from '../TextbookDiagrams';
import { App } from '../../App';

vi.mock('../BeamViewport3D', () => ({ BeamViewport3D: () => <div data-testid="mock-beam-3d" /> }));
vi.mock('../ColumnViewport3D', () => ({ ColumnViewport3D: () => <div data-testid="mock-col-3d" /> }));
vi.mock('../SlabViewport3D', () => ({ SlabViewport3D: () => <div data-testid="mock-slab-3d" /> }));
vi.mock('../WallVisuals', () => ({ WallVisuals: () => <div data-testid="mock-wall-visuals" /> }));
vi.mock('../StairVisuals', () => ({ StairVisuals: () => <div data-testid="mock-stair-visuals" /> }));

const TEXTBOOK = textbookRaw as unknown as TextbookData;
const SNAPSHOT = snapshotRaw as unknown as {
  count: number;
  examples: Array<{ id: string; element: string }>;
};

describe('Wave C: Single-Source Dual-Output University Textbook (Online Reader + Typst PDF)', () => {
  it('contains all 11 chapters, 39 official HK BD publications, 7 corrected CEDD Geoguides, and exact PolyU rebar tables', () => {
    expect(TEXTBOOK.chapters).toHaveLength(11);
    expect(TEXTBOOK.chapters[0].id).toBe('ch1-fundamentals');
    expect(TEXTBOOK.chapters[10].id).toBe('ch11-prestressed-intro');

    // All 39 official HK Buildings Department codes, manuals & guidelines
    expect(TEXTBOOK.bdCodesCatalogue).toHaveLength(39);
    expect(TEXTBOOK.bdCodesCatalogue[0].no).toBe(1);
    expect(TEXTBOOK.bdCodesCatalogue[38].no).toBe(39);
    for (const pub of TEXTBOOK.bdCodesCatalogue) {
      expect(pub.url).toMatch(/^https:\/\/www\.bd\.gov\.hk\//);
    }

    // Corrected CEDD GEO Geoguides 1–7 (guards against legacy Geoguide 6/7 mislabelling)
    expect(TEXTBOOK.ceddGeoguides).toHaveLength(7);
    expect(TEXTBOOK.ceddGeoguides[5].no).toBe(6);
    expect(TEXTBOOK.ceddGeoguides[5].title).toContain('Reinforced Fill');
    expect(TEXTBOOK.ceddGeoguides[6].no).toBe(7);
    expect(TEXTBOOK.ceddGeoguides[6].title).toContain('Soil Nail');

    // Exact PolyU CSE30310 Lecture 8 standard reinforcement table parity
    const rt = TEXTBOOK.rebarTables;
    expect(rt.barCountAreasMm2['25'][rt.barCounts.indexOf(4)]).toBe(1963);
    expect(rt.barSpacingAreasMm2PerM['10'][rt.spacingsMm.indexOf(200)]).toBe(393);
    expect(rt.linkTwoLegAsvOverSv['10'][rt.linkSpacingsMm.indexOf(150)]).toBe(1.047);
    // Clean integer formatting for 2–12 bars
    for (const dia of rt.barDiasMm) {
      const areas = rt.barCountAreasMm2[String(dia)];
      expect(areas).toHaveLength(rt.barCounts.length);
      for (let i = 1; i < areas.length; i++) {
        expect(Number.isInteger(areas[i])).toBe(true);
      }
    }

    // All 35 worked examples from snapshot are linked into Chapters 3–9
    const linkedIds = new Set(TEXTBOOK.chapters.flatMap((c) => c.exampleIds ?? []));
    expect(SNAPSHOT.examples.length).toBeGreaterThanOrEqual(35);
    for (const ex of SNAPSHOT.examples) {
      expect(linkedIds.has(ex.id), `Snapshot example ${ex.id} missing from textbookData.json`).toBe(true);
    }
  });

  it('compiles every LaTeX equation in textbookData.json cleanly with KaTeX throwOnError=true', () => {
    const allLatex: { source: string; latex: string }[] = [];

    for (const ch of TEXTBOOK.chapters) {
      for (const sec of ch.sections) {
        for (const eq of sec.equations ?? []) {
          allLatex.push({ source: `${ch.id}/${sec.id}/${eq.eqNo}`, latex: eq.latex });
        }
      }
    }
    for (const step of TEXTBOOK.continuousTBeamCaseStudy.steps) {
      allLatex.push({ source: `abcd/${step.stepNo}`, latex: step.latex });
    }
    for (const rule of TEXTBOOK.sanityRules) {
      allLatex.push({ source: `sanity/${rule.no}`, latex: rule.formulaLatex });
    }

    expect(allLatex.length).toBeGreaterThanOrEqual(25);
    for (const item of allLatex) {
      expect(() => katex.renderToString(item.latex, { displayMode: true, throwOnError: true }), item.source).not.toThrow();
    }
  });

  it('executes the PolyU Lecture 5 Continuous 3-Span T-Beam ABCD loadable case cleanly through analyzeBeam', () => {
    const beamInputs = TEXTBOOK.continuousTBeamCaseStudy.loadableBeamInputs;
    expect(beamInputs.sectionType).toBe('t-beam');
    expect(beamInputs.spanCount).toBe(3);
    expect(beamInputs.spanMode).toBe('equal');
    expect(beamInputs.spanM).toBe(5.0);

    const res = analyzeBeam(beamInputs);
    expect(res.spanCount).toBe(3);
    expect(res.spanLengthsM).toEqual([5, 5, 5]);
    expect(Number.isFinite(res.governingMoment_kNm)).toBe(true);
    expect(res.governingMoment_kNm).toBeGreaterThan(200);
    expect(res.effectiveFlangeWidthMm).toBeGreaterThan(beamInputs.widthMm);
    expect(Number.isFinite(res.flexure.Mu_cap_kNm)).toBe(true);
    expect(res.flexure.Mu_cap_kNm).toBeGreaterThan(0);
  });

  it('renders all 6 native SVG textbook diagrams in Paper Light and Dark Slate themes and ships matching print SVGs', () => {
    const ids: TextbookDiagramId[] = [
      'stress-block',
      'flanged-beam',
      'continuous-tbeam-abcd',
      'shear-truss',
      'column-interaction',
      'prestressed-concept',
    ];

    for (const id of ids) {
      const lightHtml = renderToStaticMarkup(<TextbookDiagram id={id} paperMode={true} />);
      const darkHtml = renderToStaticMarkup(<TextbookDiagram id={id} paperMode={false} />);
      expect(lightHtml).toContain(`data-testid="textbook-diagram-${id}"`);
      expect(darkHtml).toContain(`data-testid="textbook-diagram-${id}"`);

      const printSvgPath = path.resolve(process.cwd(), 'scripts', 'manual', 'diagrams', `${id}.svg`);
      expect(fs.existsSync(printSvgPath), `Missing print diagram ${printSvgPath}`).toBe(true);
      expect(fs.statSync(printSvgPath).size).toBeGreaterThan(1_000);
    }
  });

  it('renders OnlineTextbookReader in default Paper Light mode with TOC, search, KaTeX math, SVG diagram, and PDF download', () => {
    const closedHtml = renderToStaticMarkup(
      <OnlineTextbookReader
        open={false}
        version={APP_VERSION}
        manualPdfUrl={`/HKStructViz-User-Manual-v${APP_VERSION}.pdf`}
        manualPdfFilename={`HKStructViz-User-Manual-v${APP_VERSION}.pdf`}
        onClose={() => {}}
        onLoadWorkedExample={() => {}}
        onLoadContinuousTBeamCase={() => {}}
      />
    );
    expect(closedHtml).toBe('');

    const openHtml = renderToStaticMarkup(
      <OnlineTextbookReader
        open={true}
        version={APP_VERSION}
        manualPdfUrl={`/HKStructViz-User-Manual-v${APP_VERSION}.pdf`}
        manualPdfFilename={`HKStructViz-User-Manual-v${APP_VERSION}.pdf`}
        onClose={() => {}}
        onLoadWorkedExample={() => {}}
        onLoadContinuousTBeamCase={() => {}}
      />
    );

    expect(openHtml).toContain('data-testid="online-textbook-reader"');
    expect(openHtml).toContain('data-theme="paper"');
    expect(openHtml).toContain('data-testid="textbook-toc"');
    expect(openHtml).toContain('data-testid="textbook-search-input"');
    expect(openHtml).toContain('data-testid="textbook-theme-toggle"');
    expect(openHtml).toContain('data-testid="textbook-download-pdf"');
    expect(openHtml).toContain(`HKStructViz-User-Manual-v${APP_VERSION}.pdf`);
    expect(openHtml).toContain('data-testid="textbook-chapter-ch1-fundamentals"');
    expect(openHtml).toContain('data-testid="textbook-diagram-stress-block"');
    expect(openHtml).toContain('class="katex"');
  });

  it('wires Online Textbook button beside PDF download in App header without eagerly mounting the reader', () => {
    const html = renderToStaticMarkup(<App />);
    const expectedFilename = `HKStructViz-User-Manual-v${APP_VERSION}.pdf`;
    expect(html).toContain('data-testid="open-online-textbook"');
    expect(html).toContain('data-testid="download-user-manual"');
    expect(html).toContain(`download="${expectedFilename}"`);
    expect(html).not.toContain('data-testid="online-textbook-reader"');

    const manualPath = path.resolve(process.cwd(), 'public', expectedFilename);
    expect(fs.existsSync(manualPath)).toBe(true);
    expect(fs.statSync(manualPath).size).toBeGreaterThan(500_000);
  });
});
