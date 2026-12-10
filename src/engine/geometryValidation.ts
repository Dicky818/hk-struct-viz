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
