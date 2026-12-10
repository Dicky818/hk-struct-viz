import type { SlabInputs } from '../types/slab';

/**
 * D2-SLAB-01 phased remediation complete (Phases 1–3, v0.16.6–v0.16.8):
 * - One-way solid slabs: Table 6.3 / Table 6.8 strict verification + anchorage gate.
 * - Two-way solid slabs (Phase 1): Per-edge Table 6.7 / Table 6.3 / Table 6.8 + orthogonal top steel + anchorage gate.
 * - Ribbed & two-way waffle slabs (Phases 2–3): Hogging top steel & d_top rib shear (Cl. 6.1.4.4(g)) +
 *   Cl. 6.1.4.4(a) solid-head 1.5d coverage guard (NOT_ASSESSED when cutting into ribs).
 * - Flat slabs (Phase 3): Orthogonal top steel d_top,avg, explicit drop-edge outer top steel (no 0.75 fallback,
 *   fail-closed BLOCKED if missing), exact Fig. 6.14 rectangular ray projection (multi-opening NOT_ASSESSED),
 *   strict v < vc & h <= 200 boundary, and design-aid links (WARN) vs unverified installed links.
 *
 * NOTE: Releasing the active software hold does NOT close historical D2-SLAB-01 issued calculation sheets;
 * historical audit disposal remains tracked separately in docs/audits/d2-slab-01-historical/.
 */
export function isSlabShearRelianceHeld(
  _inputs: Pick<SlabInputs, 'slabType'> & Partial<Pick<SlabInputs, 'waffleDirection'>>
): boolean {
  return false;
}

export const SLAB_SHEAR_HOLD_ZH = 'D2-SLAB-01 — 禁止工程依賴：無梁平板柱周／托板外緣沖切及雙向井字板沖切仍待第三階段修復與獨立工程覆核（實心單向板、雙向板及單向密肋板已依 Table 6.3／Table 6.8／Cl. 6.1.4.4 完成分階段修復並維持延伸錨固確認要求）。平板雙向頂筋、托板外緣實配頂筋與實配沖切箍筋尚未完成核驗；局部或整體數值狀態、零所需箍筋與建議筋量均不可採用。此限制持續適用於畫面、3D 及 A4。';
export const SLAB_SHEAR_HOLD_EN = 'D2-SLAB-01 — ENGINEERING RELIANCE PROHIBITED. Flat-slab column/drop-edge punching and two-way waffle punching remain under Phase 3 remediation and independent review (one-way/two-way solid slabs and one-way ribbed slabs have completed phased shear remediation with explicit anchorage confirmation). Flat-slab orthogonal top steel, drop-edge provided top steel and installed punching links remain unverified; local/global verdicts, zero required links and suggested reinforcement must not be adopted on screen, 3D or A4.';
