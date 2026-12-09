/** W3 input gate, not a CoP capacity rule. No defaults or numeric coercion. */
export type GeometryElement = 'beam' | 'slab';
export function invalidSectionGeometry(element: GeometryElement, inputs: unknown): string | null {
  const key = element === 'beam' ? 'depthMm' : 'thicknessMm';
  const value = inputs && typeof inputs === 'object' ? (inputs as Record<string, unknown>)[key] : undefined;
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) return null;
  return element === 'beam'
    ? '已封鎖 BLOCKED：梁高須為有限正數（mm）。請輸入有效梁高或載入有效算例後重新分析。Beam height must be a finite positive number (mm). Enter a valid height or load a valid example to resume analysis.'
    : '已封鎖 BLOCKED：板厚須為有限正數（mm）。請輸入有效板厚或載入有效算例後重新分析。Slab thickness must be a finite positive number (mm). Enter a valid thickness or load a valid example to resume analysis.';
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
