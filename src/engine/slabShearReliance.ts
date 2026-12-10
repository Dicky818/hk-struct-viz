import type { SlabInputs } from '../types/slab';

/** D2-SLAB-01 is a persistent engineering hold, not a load/utilisation test.
 * The Table6.3 constant repair does not validate direction/section pairing,
 * effective steel, drop-edge 0.75 steel, anchorage or installed links.
 * Keep independent of computed status so PASS/FAIL or missing strips cannot
 * accidentally release a model. One-way and transfer use separate engines.
 */
export function isSlabShearRelianceHeld(inputs: Pick<SlabInputs, 'slabType'>): boolean {
  return inputs.slabType === 'flat-slab' || inputs.slabType === 'waffle';
}

export const SLAB_SHEAR_HOLD_ZH = 'D2-SLAB-01 — 禁止工程依賴：平板柱周／托板外緣沖切及密肋／井字板肋剪力仍未完成分階段修復與獨立工程覆核（實心單向板及雙向板線剪力已改用逐邊 Table 6.3／Table 6.8 檢核並維持延伸錨固確認要求）。平板實配箍筋、托板外緣頂筋及井字板實心頭負彎矩頂筋尚未核驗；局部或整體數值狀態、零所需箍筋與建議筋量均不可採用。此限制持續適用於畫面、3D 及 A4，直至完成修復與獨立批准。';
export const SLAB_SHEAR_HOLD_EN = 'D2-SLAB-01 — ENGINEERING RELIANCE PROHIBITED. Flat-slab column/drop-edge punching and ribbed/waffle rib shear remain under phased remediation and independent review (ordinary one-way and two-way solid slab linear shear use per-edge Table 6.3/6.8 checks with explicit anchorage confirmation). Flat-slab installed links, drop-edge top steel and waffle solid-head hogging tension steel remain unverified; local/global verdicts, zero required links and suggested reinforcement must not be adopted on screen, 3D or A4.';
