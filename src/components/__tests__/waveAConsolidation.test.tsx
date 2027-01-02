import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { PadFootingWorkspace } from '../PadFootingWorkspace';
import { PileCapWorkspace } from '../PileCapWorkspace';
import { WallWorkspace } from '../WallWorkspace';
import { ProjectWorkspace } from '../ProjectWorkspace';
import { usePadFootingStore } from '../../store/usePadFootingStore';
import { usePileCapStore } from '../../store/usePileCapStore';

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

describe('Wave A: Workspace UI bug fixes & Project->Pile Cap handoff', () => {
  it('PadFootingWorkspace honours selectedStepId expand/collapse while preserving print:block DOM', () => {
    usePadFootingStore.getState().setSelectedStepId('pf.sls.bearing');
    const html = renderToStaticMarkup(<PadFootingWorkspace version="0.20.0" sha="wave-a" />);
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('hidden print:block');
  });

  it('PileCapWorkspace expands only the selected step on screen while keeping print:block DOM for others', () => {
    usePileCapStore.getState().reset();
    const html = renderToStaticMarkup(<PileCapWorkspace version="0.20.0" sha="wave-a" />);
    const expandedCount = (html.match(/aria-expanded="true"/g) ?? []).length;
    const collapsedCount = (html.match(/aria-expanded="false"/g) ?? []).length;
    expect(expandedCount).toBe(1);
    expect(collapsedCount).toBeGreaterThanOrEqual(4);
    expect(html).toContain('hidden print:block');
  });

  it('WallWorkspace Scope banner accurately reflects Cl. 6.2.2 axial/N-M/shear checks', () => {
    const html = renderToStaticMarkup(<WallWorkspace version="0.20.0" sha="wave-a" />);
    expect(html).toContain('24 層面內 N–M 應變相容');
    expect(html).not.toContain('未檢核抗剪、N–M 承載力');
  });

  it('ProjectWorkspace renders Send to Pile Cap action when wired', () => {
    const html = renderToStaticMarkup(
      <ProjectWorkspace
        version="0.20.0"
        sha="wave-a"
        onSendColumnToPadFooting={() => {}}
        onSendColumnToPileCap={() => {}}
      />
    );
    expect(html).toContain('data-testid="send-column-to-pile-cap"');
    expect(html).toContain('Send to Pile Cap');
  });
});
