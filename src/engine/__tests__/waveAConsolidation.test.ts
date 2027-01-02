import { describe, expect, it } from 'vitest';
import { calcTable63Vc, evaluateTable63Vc } from '../hkcpMaterials';
import { resolveBeamConcreteShear } from '../beamShearTrace';
import { calculateSlabTable63 } from '../slabShear';
import { computeTable63VcMPa } from '../padFootingSolver';
import { DEFAULT_PROJECT_BENCHMARK } from '../projectTransferSolver';
import { loadProjectFromHash, projectShareUrl } from '../../store/useProjectStore';

describe('Wave A: Canonical HKCP Table 6.3 vc single source of truth', () => {
  it('enforces Table 6.3 Note 1–3 bounds: rho [0.15, 3.0], depth floor 1.0 vs 0.67, fcu cap 80 MPa', () => {
    const noLinksDeep = evaluateTable63Vc({ rhoPct: 0.08, dMm: 2200, fcu: 100, hasMinShearLinks: false });
    expect(noLinksDeep.rhoEffPct).toBe(0.15);
    expect(noLinksDeep.depthFloor).toBe(0.67);
    expect(noLinksDeep.depthFactor).toBe(0.67);
    expect(noLinksDeep.fcuEff).toBe(80);
    expect(noLinksDeep.strengthFactor).toBeCloseTo(Math.pow(80 / 25, 1 / 3), 12);

    const withLinksDeep = evaluateTable63Vc({ rhoPct: 4.2, dMm: 1000, fcu: 20, hasMinShearLinks: true });
    expect(withLinksDeep.rhoEffPct).toBe(3.0);
    expect(withLinksDeep.depthFloor).toBe(1);
    expect(withLinksDeep.depthFactor).toBe(1);
    expect(withLinksDeep.fcuEff).toBe(25);
    expect(withLinksDeep.strengthFactor).toBe(1);
  });

  it('produces identical vc across beam, slab, pad footing, and legacy calcTable63Vc callers', () => {
    const fcu = 45;
    const b = 300;
    const d = 540;
    const As = 1472.62;
    const rho = (100 * As) / (b * d);

    const canonicalWithLinks = evaluateTable63Vc({ rhoPct: rho, dMm: d, fcu, hasMinShearLinks: true });
    const canonicalNoLinks = evaluateTable63Vc({ rhoPct: rho, dMm: d, fcu, hasMinShearLinks: false });

    expect(resolveBeamConcreteShear({ bv: b, d, As_prov: As, fcu }).vc_MPa).toBeCloseTo(canonicalWithLinks.vcMPa, 12);
    expect(
      calculateSlabTable63({ fcu, AsEffectiveMm2: As, bMm: b, dMm: d, qualifyingMinimumLinks: false }).vcMPa
    ).toBeCloseTo(canonicalNoLinks.vcMPa, 12);
    expect(computeTable63VcMPa(rho, d, fcu)).toBeCloseTo(canonicalNoLinks.vcMPa, 12);
    expect(calcTable63Vc(fcu, As, b * d, d, true)).toBeCloseTo(canonicalWithLinks.vcMPa, 12);
  });
});

describe('Wave A: Project #state= share URL round-trip', () => {
  it('encodes element="project" and restores modified ProjectModelState cleanly', () => {
    const modified = {
      ...DEFAULT_PROJECT_BENCHMARK,
      slabs: DEFAULT_PROJECT_BENCHMARK.slabs.map((s) => ({ ...s, qkKPa: 4.5, revision: s.revision + 1 })),
    };
    const url = projectShareUrl(modified, 'https://dicky818.github.io/hk-struct-viz/?example=BM1');
    expect(url).toContain('https://dicky818.github.io/hk-struct-viz/#state=');
    const hash = url.slice(url.indexOf('#state='));
    const decoded = JSON.parse(decodeURIComponent(atob(hash.slice('#state='.length))));
    expect(decoded.element).toBe('project');

    const restored = loadProjectFromHash(hash);
    expect(restored).not.toBeNull();
    expect(restored!.slabs[0].qkKPa).toBe(4.5);
  });

  it('returns null safely for non-project or corrupt share hashes', () => {
    expect(loadProjectFromHash('#state=%%%invalid%%%')).toBeNull();
    const beamHash = `#state=${btoa(encodeURIComponent(JSON.stringify({ element: 'beam', inputs: {} })))}`;
    expect(loadProjectFromHash(beamHash)).toBeNull();
  });
});
