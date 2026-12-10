import type { SlabInputs } from '../types/slab';

/** D2-SLAB-01 is a persistent engineering hold, not a load/utilisation test.
 * The Table6.3 constant repair does not validate direction/section pairing,
 * effective steel, drop-edge 0.75 steel, anchorage or installed links.
 * Keep independent of computed status so PASS/FAIL or missing strips cannot
 * accidentally release a model. One-way and transfer use separate engines.
 */
export function isSlabShearRelianceHeld(
  inputs: Pick<SlabInputs, 'slabType'> & Partial<Pick<SlabInputs, 'waffleDirection'>>
): boolean {
  return (
    inputs.slabType === 'flat-slab' ||
    (inputs.slabType === 'waffle' && inputs.waffleDirection !== 'one-way')
  );
}

export const SLAB_SHEAR_HOLD_ZH = 'D2-SLAB-01 — 禁止工程依賴：無梁平板柱周／托板外緣沖切及雙向井字板沖切仍待第三階段修復與獨立工程覆核（實心單向板、雙向板及單向密肋板已依 Table 6.3／Table 6.8／Cl. 6.1.4.4 完成分階段修復並維持延伸錨固確認要求）。平板雙向頂筋、托板外緣實配頂筋與實配沖切箍筋尚未完成核驗；局部或整體數值狀態、零所需箍筋與建議筋量均不可採用。此限制持續適用於畫面、3D 及 A4。';
export const SLAB_SHEAR_HOLD_EN = 'D2-SLAB-01 — ENGINEERING RELIANCE PROHIBITED. Flat-slab column/drop-edge punching and two-way waffle punching remain under Phase 3 remediation and independent review (one-way/two-way solid slabs and one-way ribbed slabs have completed phased shear remediation with explicit anchorage confirmation). Flat-slab orthogonal top steel, drop-edge provided top steel and installed punching links remain unverified; local/global verdicts, zero required links and suggested reinforcement must not be adopted on screen, 3D or A4.';
