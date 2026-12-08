import type { SlabInputs } from '../types/slab';

export const SLAB_ULS_EXAMPLE_ID = 'slab-uls-self-weight-160mm';

/** Teaching fixture, not a floor-use preset or a design compliance assertion. */
export function makeSlabUlsExample(): SlabInputs {
  return {
    slabType: 'one-way', lxM: 4, lyM: 6, thicknessMm: 160, coverMm: 25,
    oneWaySupport: 'simply-supported', oneWaySpanCount: 3, twoWayCase: 'case1_interior',
    columnLocation: 'internal', colWidthXmm: 500, colWidthYmm: 500,
    hasDropPanel: false, dropSizeXmm: 2000, dropSizeYmm: 2000, dropExtraDepthMm: 100,
    hasColumnHead: false, columnHeadDiaMm: 1000, useExactMomentTransfer: false,
    mtTransferKNm: 0, applyFlatSlab09Factor: true,
    hasOpening: false, openingOffsetXmm: 600, openingOffsetYmm: 0,
    openingWidthXmm: 300, openingWidthYmm: 300,
    waffleDirection: 'one-way', toppingMm: 80, ribWidthMm: 150, ribSpacingMm: 900,
    solidHeadSizeMm: 1800, fcu: 35, mainSteelGrade: '500B', linkSteelGrade: '500B',
    barDiaX: 12, barSpacingXmm: 150, barDiaY: 10, barSpacingYmm: 200,
    topBarDia: 12, topBarSpacingMm: 150, waffleBarsPerRib: 2, punchLinkDia: 10,
    includeSelfWeight: true, gkFinishesKPa: 2, qkImposedKPa: 3, crackLimitMm: 0.3,
  };
}
