/** W3 input gate, not a CoP capacity rule. No defaults or numeric coercion. */
export type GeometryElement = 'beam' | 'slab';
export function invalidSectionGeometry(element: GeometryElement, inputs: unknown): string | null {
  const key = element === 'beam' ? 'depthMm' : 'thicknessMm';
  const value = inputs && typeof inputs === 'object' ? (inputs as Record<string, unknown>)[key] : undefined;
  if (!(typeof value === 'number' && Number.isFinite(value) && value > 0)) {
    return element === 'beam'
      ? '已封鎖 BLOCKED：梁高須為有限正數（mm）。請輸入有效梁高或載入有效算例後重新分析。Beam height must be a finite positive number (mm). Enter a valid height or load a valid example to resume analysis.'
      : '已封鎖 BLOCKED：板厚須為有限正數（mm）。請輸入有效板厚或載入有效算例後重新分析。Slab thickness must be a finite positive number (mm). Enter a valid thickness or load a valid example to resume analysis.';
  }
  if (element === 'slab' && inputs && typeof inputs === 'object') {
    const raw = inputs as Record<string, unknown>;
    const slabType = typeof raw.slabType === 'string' ? raw.slabType : undefined;
    const h = value;
    if (typeof raw.coverMm !== 'undefined' && (typeof raw.coverMm !== 'number' || !Number.isFinite(raw.coverMm) || raw.coverMm < 0)) {
      return '已封鎖 BLOCKED：保護層厚度須為非負有限數值（mm）。Concrete cover must be a finite non-negative number (mm).';
    }
    const spacingKeys = ['barSpacingXmm', 'barSpacingYmm', 'topBarSpacingMm', 'topBarSpacingYmm'] as const;
    for (const sk of spacingKeys) {
      const sv = raw[sk];
      if (typeof sv !== 'undefined' && (typeof sv !== 'number' || !Number.isFinite(sv) || sv <= 0)) {
        return `已封鎖 BLOCKED：鋼筋間距 ${sk} 須為有限正數（mm），不可為零或負值。Bar spacing ${sk} must be a finite positive number (mm).`;
      }
    }
    if (slabType !== 'transfer-slab' && typeof raw.coverMm === 'number' && typeof raw.barDiaX === 'number' && typeof raw.barDiaY === 'number' && typeof raw.topBarDia === 'number') {
      const cover = raw.coverMm;
      const diaX = raw.barDiaX;
      const diaY = raw.barDiaY;
      const topX = raw.topBarDia;
      const topY = typeof raw.topBarDiaY === 'number' ? raw.topBarDiaY : topX;
      const dx = h - cover - diaX / 2;
      const dy = h - cover - diaX - diaY / 2;
      const dTopX = h - cover - topX / 2;
      const dTopY = h - cover - topX - topY / 2;
      if (![dx, dy, dTopX, dTopY].every((d) => Number.isFinite(d) && d > 0)) {
        return `已封鎖 BLOCKED：由板厚、保護層與鋼筋直徑推算之有效深度 <= 0（dx=${dx.toFixed(1)}, dy=${dy.toFixed(1)}, d_topX=${dTopX.toFixed(1)}, d_topY=${dTopY.toFixed(1)} mm）；不作隱性夾值。Computed effective depth <= 0; no silent clamping permitted.`;
      }
    }
    if (slabType === 'waffle') {
      const bw = raw.ribWidthMm;
      const sr = raw.ribSpacingMm;
      const hf = raw.toppingMm;
      const sh = raw.solidHeadSizeMm;
      const bars = raw.waffleBarsPerRib;
      const topBars = raw.waffleTopBarsPerRib;
      if (typeof bw === 'number' && (!Number.isFinite(bw) || bw <= 0)) {
        return '已封鎖 BLOCKED：肋寬 bw 須為有限正數（mm）。Rib width bw must be a finite positive number (mm).';
      }
      if (typeof sr === 'number' && typeof bw === 'number' && (!Number.isFinite(sr) || sr <= bw)) {
        return '已封鎖 BLOCKED：肋距 sr 須嚴格大於肋寬 bw（mm）；不作隱性調整。Rib spacing sr must strictly exceed rib width bw (mm).';
      }
      if (typeof hf === 'number' && (!Number.isFinite(hf) || hf <= 0 || hf >= h)) {
        return '已封鎖 BLOCKED：面層厚度 hf 須大於 0 且嚴格小於總板深 h（mm）；不作隱性調整。Topping thickness hf must satisfy 0 < hf < h (mm).';
      }
      if (typeof sh === 'number' && (!Number.isFinite(sh) || sh < 0)) {
        return '已封鎖 BLOCKED：實心頭尺寸須為非負有限數值（mm）。Solid head size must be a finite non-negative number (mm).';
      }
      if (typeof bars === 'number' && (!Number.isFinite(bars) || bars <= 0)) {
        return '已封鎖 BLOCKED：每肋底筋枝數須為有限正數。Bottom bars per rib must be a finite positive number.';
      }
      if (typeof topBars !== 'undefined' && (typeof topBars !== 'number' || !Number.isFinite(topBars) || topBars <= 0)) {
        return '已封鎖 BLOCKED：每肋頂筋枝數須為有限正數。Top bars per rib must be a finite positive number.';
      }
    }
    if (slabType === 'flat-slab' || (slabType === 'waffle' && raw.waffleDirection === 'two-way')) {
      const cx = raw.colWidthXmm;
      const cy = raw.colWidthYmm;
      if (typeof cx === 'number' && (!Number.isFinite(cx) || cx <= 0)) {
        return '已封鎖 BLOCKED：柱寬 cx 須為有限正數（mm）。Column width cx must be a finite positive number (mm).';
      }
      if (typeof cy === 'number' && (!Number.isFinite(cy) || cy <= 0)) {
        return '已封鎖 BLOCKED：柱深 cy 須為有限正數（mm）。Column depth cy must be a finite positive number (mm).';
      }
      const hasDrop = slabType === 'flat-slab' && raw.hasDropPanel === true;
      const dropExtra = typeof raw.dropExtraDepthMm === 'number' ? raw.dropExtraDepthMm : 0;
      if (hasDrop && (!Number.isFinite(dropExtra) || dropExtra < 0)) {
        return '已封鎖 BLOCKED：托板加厚深度須為非負有限數值（mm）。Drop extra depth must be a finite non-negative number (mm).';
      }
      const hAtCol = hasDrop ? h + dropExtra : h;
      if (typeof raw.coverMm === 'number' && typeof raw.topBarDia === 'number') {
        const topX = raw.topBarDia;
        const topY = typeof raw.topBarDiaY === 'number' ? raw.topBarDiaY : topX;
        const dColX = hAtCol - raw.coverMm - topX / 2;
        const dColY = hAtCol - raw.coverMm - topX - topY / 2;
        if (!(Number.isFinite(dColX) && dColX > 0 && Number.isFinite(dColY) && dColY > 0)) {
          return `已封鎖 BLOCKED：柱周頂層有效深度 <= 0（d_col,X=${dColX.toFixed(1)}, d_col,Y=${dColY.toFixed(1)} mm）；不作隱性夾值。Column top effective depth <= 0; no silent clamping permitted.`;
        }
      }
      if (hasDrop && dropExtra > 0) {
        const dropX = raw.dropSizeXmm;
        const dropY = raw.dropSizeYmm;
        if (typeof dropX !== 'number' || !Number.isFinite(dropX) || dropX <= 0 || typeof dropY !== 'number' || !Number.isFinite(dropY) || dropY <= 0) {
          return '已封鎖 BLOCKED：啟用托板時，托板平面寬度 dropSizeXmm 與 dropSizeYmm 須為有限正數（mm）。Drop panel plan dimensions must be finite positive numbers (mm).';
        }
        const deDiaX = raw.dropEdgeTopBarDia;
        const deSpX = raw.dropEdgeTopBarSpacingMm;
        if (typeof deDiaX !== 'number' || !Number.isFinite(deDiaX) || deDiaX <= 0 || typeof deSpX !== 'number' || !Number.isFinite(deSpX) || deSpX <= 0) {
          return '已封鎖 BLOCKED：啟用托板時須明確輸入托板外緣實配頂筋（dropEdgeTopBarDia / dropEdgeTopBarSpacingMm），不得再以 0.75 倍柱上頂筋估算。Explicit drop-edge top steel (dropEdgeTopBarDia / dropEdgeTopBarSpacingMm) is required; legacy 0.75 fallback is prohibited.';
        }
        const deDiaY = raw.dropEdgeTopBarDiaY;
        const deSpY = raw.dropEdgeTopBarSpacingYmm;
        if (typeof deDiaY !== 'undefined' && (typeof deDiaY !== 'number' || !Number.isFinite(deDiaY) || deDiaY <= 0)) {
          return '已封鎖 BLOCKED：托板外緣 Y 向頂筋直徑須為有限正數（mm）。Drop-edge Y top bar diameter must be a finite positive number (mm).';
        }
        if (typeof deSpY !== 'undefined' && (typeof deSpY !== 'number' || !Number.isFinite(deSpY) || deSpY <= 0)) {
          return '已封鎖 BLOCKED：托板外緣 Y 向頂筋間距須為有限正數（mm）。Drop-edge Y top bar spacing must be a finite positive number (mm).';
        }
        if (typeof raw.coverMm === 'number') {
          const effDeDiaY = typeof deDiaY === 'number' ? deDiaY : deDiaX;
          const dDropEdgeX = h - raw.coverMm - deDiaX / 2;
          const dDropEdgeY = h - raw.coverMm - deDiaX - effDeDiaY / 2;
          if (!(Number.isFinite(dDropEdgeX) && dDropEdgeX > 0 && Number.isFinite(dDropEdgeY) && dDropEdgeY > 0)) {
            return `已封鎖 BLOCKED：托板外緣普通板段頂層有效深度 <= 0（d_top,X=${dDropEdgeX.toFixed(1)}, d_top,Y=${dDropEdgeY.toFixed(1)} mm）。Ordinary slab top effective depth outside drop panel <= 0.`;
          }
        }
      }
    }
  }
  return null;
}
export class InvalidSectionGeometryError extends Error {
  readonly status = 'BLOCKED';
  constructor(readonly element: GeometryElement, message: string) {
    super(message);
    this.name = 'InvalidSectionGeometryError';
  }
}
export function assertSectionGeometry(element: GeometryElement, inputs: unknown): void {
  const error = invalidSectionGeometry(element, inputs);
  if (error) throw new InvalidSectionGeometryError(element, error);
}
/** Import/persistence must not borrow a worked-example critical dimension. */
export function preserveSectionDimension(raw: Record<string, unknown>, key: 'depthMm' | 'thicknessMm'): unknown {
  return Object.prototype.hasOwnProperty.call(raw, key) ? raw[key] : null;
}
/** Exact current input identity for the gate; no retained/asynchronous result revision. */
export function geometryInputRevision(inputs: unknown): string {
  return JSON.stringify(inputs, (_key, value) => typeof value === 'number' && !Number.isFinite(value) ? String(value) : value);
}
