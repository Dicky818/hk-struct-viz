import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import fs from 'node:fs';
import path from 'node:path';
import { version as APP_VERSION } from '../../../package.json';
import { ColumnParamSidebar } from '../ColumnParamSidebar';
import { analyzeColumn } from '../../engine/columnSolver';
import { useColumnStore } from '../../store/useColumnStore';
import { WallWorkspace } from '../WallWorkspace';
import { useWallStore } from '../../store/useWallStore';
import { StairWorkspace } from '../StairWorkspace';
import { App } from '../../App';

vi.mock('../BeamViewport3D', () => ({ BeamViewport3D: () => <div data-testid="mock-beam-3d" /> }));
vi.mock('../ColumnViewport3D', () => ({ ColumnViewport3D: () => <div data-testid="mock-col-3d" /> }));
vi.mock('../SlabViewport3D', () => ({ SlabViewport3D: () => <div data-testid="mock-slab-3d" /> }));
vi.mock('../WallVisuals', () => ({ WallVisuals: () => <div data-testid="mock-wall-visuals" /> }));
vi.mock('../StairVisuals', () => ({ StairVisuals: () => <div data-testid="mock-stair-visuals" /> }));

describe('v0.8.0 unified tri-pane layout, Column Condition 1–4 guide & Manual PDF button', () => {
  it('explains Column End Conditions 1–4 (Fixed/Semi-rigid/Pinned/Free & Roller/Sway distinction)', () => {
    const inputs = useColumnStore.getState().inputs;
    const result = analyzeColumn(inputs);
    const html = renderToStaticMarkup(
      <ColumnParamSidebar
        lang="zh-HK"
        inputs={inputs}
        result={result}
        activePreset="residential_rect"
        onChange={vi.fn()}
        onApplyPreset={vi.fn()}
        onSelectLoadCase={vi.fn()}
        onUpdateLoadCase={vi.fn()}
        onAddLoadCase={vi.fn()}
        onRemoveLoadCase={vi.fn()}
      />
    );
    expect(html).toContain('data-testid="column-end-cond-guide"');
    expect(html).toContain('1 · 剛接 / Fixed');
    expect(html).toContain('2 · 半剛接 / Semi-rigid');
    expect(html).toContain('3 · 鉸支 / Pinned');
    expect(html).toContain('4 · 自由端 / Free end');
    expect(html).toContain('Cl. 6.2.1.1(e)(ii)');
    expect(html).toContain('Roller / Sway');
    expect(html).toContain('Table 6.11');
    expect(html).toContain('Table 6.12');
  });

  it('uses the unified tri-pane dark-slate grid on Wall and Staircase workspaces', () => {
    const wallHtml = renderToStaticMarkup(
      <WallWorkspace store={useWallStore.getState()} version="0.8.0" sha="test" />
    );
    const stairHtml = renderToStaticMarkup(<StairWorkspace version="0.8.0" sha="test" />);

    for (const html of [wallHtml, stairHtml]) {
      expect(html).toContain('lg:grid-cols-[325px_1fr_360px]');
      expect(html).toContain('xl:grid-cols-[345px_1fr_400px]');
      expect(html).toContain('bg-slate-900/60 border-r border-slate-800');
      expect(html).toContain('bg-slate-900/60 border-l border-slate-800');
      expect(html).toContain('grid-cols-2 sm:grid-cols-4 gap-2');
    }
  });

  it('renders the top-right User Manual PDF download link in the App header', () => {
    const html = renderToStaticMarkup(<App />);
    const expectedFilename = `HKStructViz-User-Manual-v${APP_VERSION}.pdf`;
    expect(html).toContain('data-testid="download-user-manual"');
    expect(html).toContain(expectedFilename);
    expect(html).toContain(`download="${expectedFilename}"`);
    const manualPath = path.resolve(process.cwd(), 'public', expectedFilename);
    expect(fs.existsSync(manualPath)).toBe(true);
    expect(fs.statSync(manualPath).size).toBeGreaterThan(10_000);
  });
});
