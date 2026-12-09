import type { SlabInputs } from '../types/slab';

/** D2-SLAB-01 is a persistent engineering hold, not a load/utilisation test.
 * The Table6.3 constant repair does not validate direction/section pairing,
 * effective steel, drop-edge 0.75 steel, anchorage or installed links.
 * Keep independent of computed status so PASS/FAIL or missing strips cannot
 * accidentally release a model. One-way and transfer use separate engines.
 */
export function isSlabShearRelianceHeld(inputs: Pick<SlabInputs, 'slabType'>): boolean {
  return inputs.slabType === 'two-way' || inputs.slabType === 'flat-slab' || inputs.slabType === 'waffle';
}

export const SLAB_SHEAR_HOLD_ZH = 'D2-SLAB-01 — 禁止工程依賴：雙向板線剪力、平板柱周／托板外緣沖切及井字板肋剪力仍未完成獨立工程覆核。Table 6.3 常數已修正，但方向／截面／有效實配筋與延伸錨固、實配箍筋及托板外緣 0.75 頂筋假設尚未確認。局部或整體數值狀態、零所需箍筋與建議筋量均不可採用。此限制持續適用於畫面、3D 及 A4；須由獨立工程覆核者另行批准恢復使用。';
export const SLAB_SHEAR_HOLD_EN = 'D2-SLAB-01 — ENGINEERING RELIANCE PROHIBITED. Two-way line shear, flat-slab column/drop-edge punching and waffle rib shear remain under independent engineering review. Table 6.3 constants are corrected, but direction/section/effective PROVIDED steel, continuation/anchorage, installed links and the drop-edge 0.75 top-steel assumption are unverified. Local/global numerical statuses, zero required links and suggested reinforcement must not be adopted. The hold persists on screen, 3D and A4 until separate independent engineering approval.';
