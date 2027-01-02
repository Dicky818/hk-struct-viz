import type { ActiveElement, BeamInputs, BeamLoadCase } from '../types/structural';

export const HKSTRUCT_JSON_SCHEMA_VERSION = '2.0.0';

/**
 * Migrate and validate legacy BeamInputs JSON payloads (e.g. v0.1–v0.10 files
 * omitting extraPoint_kN or axialScale) before handing them to analyzeBeam.
 */
export function migrateAndValidateBeamInputs(raw: unknown): BeamInputs | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.spanM !== 'number' || !Number.isFinite(obj.spanM) || obj.spanM <= 0) {
    return null;
  }
  const next = { ...obj } as unknown as BeamInputs;
  if (Array.isArray(obj.loadCases)) {
    const migratedCases: BeamLoadCase[] = [];
    for (const item of obj.loadCases) {
      if (!item || typeof item !== 'object') return null;
      const c = item as Record<string, unknown>;
      const gammaG = typeof c.gammaG === 'number' && Number.isFinite(c.gammaG) ? c.gammaG : null;
      const gammaQ = typeof c.gammaQ === 'number' && Number.isFinite(c.gammaQ) ? c.gammaQ : null;
      if (gammaG === null || gammaQ === null) return null;
      migratedCases.push({
        id: typeof c.id === 'string' ? c.id : `LC${migratedCases.length + 1}`,
        name: typeof c.name === 'string' ? c.name : `LC${migratedCases.length + 1}`,
        enabled: c.enabled !== false,
        gammaG,
        gammaGMin: typeof c.gammaGMin === 'number' && Number.isFinite(c.gammaGMin) ? c.gammaGMin : 1.0,
        gammaQ,
        patternMode:
          c.patternMode === 'odd-spans' ||
          c.patternMode === 'even-spans' ||
          c.patternMode === 'adj-pair-12'
            ? c.patternMode
            : 'all-spans',
        extraUdl_kNm:
          typeof c.extraUdl_kNm === 'number' && Number.isFinite(c.extraUdl_kNm) ? c.extraUdl_kNm : 0,
        extraPoint_kN:
          typeof c.extraPoint_kN === 'number' && Number.isFinite(c.extraPoint_kN) ? c.extraPoint_kN : 0,
        axialScale:
          typeof c.axialScale === 'number' && Number.isFinite(c.axialScale) ? c.axialScale : 1.4,
      });
    }
    next.loadCases = migratedCases;
  }
  return next;
}

export async function exportActiveElementJson(
  activeElement: ActiveElement,
  version: string
): Promise<void> {
  const { useWorkedExampleStore } = await import('../store/useWorkedExampleStore');
  const activeEx = useWorkedExampleStore.getState().getActiveExample(activeElement);

  let elementPayload: Record<string, unknown>;
  if (activeElement === 'project') {
    const { useProjectStore } = await import('../store/useProjectStore');
    elementPayload = { element: 'project', project: useProjectStore.getState().model };
  } else if (activeElement === 'pile-cap') {
    const { usePileCapStore } = await import('../store/usePileCapStore');
    elementPayload = { element: 'pile-cap', inputs: usePileCapStore.getState().inputs };
  } else if (activeElement === 'pad-footing') {
    const { usePadFootingStore } = await import('../store/usePadFootingStore');
    elementPayload = { element: 'pad-footing', inputs: usePadFootingStore.getState().inputs };
  } else if (activeElement === 'staircase') {
    const { useStairStore, stairPayload } = await import('../store/useStairStore');
    elementPayload = stairPayload(useStairStore.getState()) as unknown as Record<string, unknown>;
  } else if (activeElement === 'wall') {
    const { useWallStore, wallPayload } = await import('../store/useWallStore');
    elementPayload = wallPayload(useWallStore.getState()) as unknown as Record<string, unknown>;
  } else if (activeElement === 'column') {
    const { useColumnStore } = await import('../store/useColumnStore');
    elementPayload = { element: 'column', inputs: useColumnStore.getState().inputs };
  } else if (activeElement === 'slab') {
    const { useSlabStore } = await import('../store/useSlabStore');
    elementPayload = { element: 'slab', inputs: useSlabStore.getState().inputs };
  } else {
    const { useBeamStore } = await import('../store/useBeamStore');
    elementPayload = { element: 'beam', inputs: useBeamStore.getState().inputs };
  }

  const payload = {
    app: 'HKStructViz',
    schemaVersion: HKSTRUCT_JSON_SCHEMA_VERSION,
    version,
    exportedAt: new Date().toISOString(),
    ...(activeEx
      ? {
          exampleMeta: {
            id: activeEx.id,
            revision: activeEx.revision,
            stationHint: activeEx.stationHint,
          },
        }
      : {}),
    ...elementPayload,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `hkstructviz-${activeElement}-v${version}.hkstruct.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function importElementJsonPayload(
  parsed: Record<string, unknown>,
  setActiveElement: (el: ActiveElement) => void
): Promise<boolean> {
  const nextInputs = (parsed.inputs ?? parsed) as Record<string, unknown>;

  if (parsed.element === 'project' || parsed.project) {
    const { useProjectStore } = await import('../store/useProjectStore');
    if (useProjectStore.getState().importProjectJson(parsed)) {
      setActiveElement('project');
      return true;
    }
    return false;
  }

  if (parsed.element === 'pile-cap') {
    const { usePileCapStore, parsePileCapProject } = await import('../store/usePileCapStore');
    const pc = parsePileCapProject(parsed);
    if (pc) {
      usePileCapStore.getState().setInputs(pc);
      setActiveElement('pile-cap');
      return true;
    }
    return false;
  }

  if (parsed.element === 'pad-footing') {
    const { usePadFootingStore, parsePadFootingProject } = await import('../store/usePadFootingStore');
    const pf = parsePadFootingProject(parsed);
    if (pf) {
      usePadFootingStore.getState().setInputs(pf);
      setActiveElement('pad-footing');
      return true;
    }
    return false;
  }

  if (parsed.element === 'staircase') {
    const { useStairStore } = await import('../store/useStairStore');
    useStairStore.getState().importProject(parsed);
    setActiveElement('staircase');
    return true;
  }

  if (parsed.element === 'wall') {
    const { useWallStore } = await import('../store/useWallStore');
    useWallStore.getState().importProject(parsed);
    setActiveElement('wall');
    return true;
  }

  if (parsed.element === 'slab' || typeof nextInputs?.lxM === 'number') {
    const { useSlabStore } = await import('../store/useSlabStore');
    useSlabStore.getState().setInputs(nextInputs as never, null);
    setActiveElement('slab');
    return true;
  }

  if (parsed.element === 'column' || typeof nextInputs?.clearHeightM === 'number') {
    const { useColumnStore } = await import('../store/useColumnStore');
    useColumnStore.getState().setInputs(nextInputs as never, null);
    setActiveElement('column');
    return true;
  }

  const migratedBeam = migrateAndValidateBeamInputs(nextInputs);
  if (migratedBeam) {
    const { useBeamStore } = await import('../store/useBeamStore');
    useBeamStore.getState().setInputs(migratedBeam, null);
    setActiveElement('beam');
    return true;
  }

  return false;
}

export async function buildActiveShareUrl(activeElement: ActiveElement): Promise<string> {
  if (activeElement === 'project') {
    const { useProjectStore, projectShareUrl } = await import('../store/useProjectStore');
    return projectShareUrl(useProjectStore.getState().model, window.location.href);
  }
  if (activeElement === 'staircase') {
    const { useStairStore, stairShareUrl } = await import('../store/useStairStore');
    return stairShareUrl(useStairStore.getState(), window.location.href);
  }
  if (activeElement === 'wall') {
    const { useWallStore, wallShareUrl } = await import('../store/useWallStore');
    return wallShareUrl(useWallStore.getState(), window.location.href);
  }
  if (activeElement === 'slab') {
    const { useSlabStore } = await import('../store/useSlabStore');
    return useSlabStore.getState().encodeShareUrl();
  }
  if (activeElement === 'column') {
    const { useColumnStore } = await import('../store/useColumnStore');
    return useColumnStore.getState().encodeShareUrl();
  }
  if (activeElement === 'pile-cap') {
    const { usePileCapStore } = await import('../store/usePileCapStore');
    const payload = { element: 'pile-cap', inputs: usePileCapStore.getState().inputs };
    const base = window.location.href.split(/[?#]/)[0];
    return `${base}#state=${btoa(encodeURIComponent(JSON.stringify(payload)))}`;
  }
  if (activeElement === 'pad-footing') {
    const { usePadFootingStore } = await import('../store/usePadFootingStore');
    const payload = { element: 'pad-footing', inputs: usePadFootingStore.getState().inputs };
    const base = window.location.href.split(/[?#]/)[0];
    return `${base}#state=${btoa(encodeURIComponent(JSON.stringify(payload)))}`;
  }
  const { useBeamStore } = await import('../store/useBeamStore');
  return useBeamStore.getState().encodeShareUrl();
}
