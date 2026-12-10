import type { ColumnLocationType } from '../types/slab';

function normalizeAngleDelta(angle: number, ref: number): number {
  let diff = angle - ref;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  return diff;
}

/**
 * Exact HKCP-2020 Cl. 6.1.5.7(g) Fig. 6.14 (printed p.75 / PDF p.89) radial-ray projection
 * of a single rectangular opening onto a rectangular punching perimeter at distance `distFromFaceMm`
 * from the loaded area (`cxMm x cyMm`), centred at (0, 0).
 *
 * - Clear distance < 6 * dEffMm triggers projection.
 * - Unverified single-hole small-opening exemption (width < min(c/4, h/2)) is NOT silently enabled
 *   because this input model supplies no verified adjacency contract; every supported opening within
 *   6d is conservatively projected (`ignoredSmall: false`), while `smallHoleWidthEligible` is reported
 *   for traceability only.
 */
export function calcExactRectOpeningDeduction(params: {
  location: ColumnLocationType;
  cxMm: number;
  cyMm: number;
  distFromFaceMm: number;
  dEffMm: number;
  hAtColMm?: number;
  hasOpening: boolean;
  offsetXmm: number;
  offsetYmm: number;
  widthXmm: number;
  widthYmm: number;
}): {
  within6d: boolean;
  ignoredSmall: boolean;
  smallHoleWidthEligible: boolean;
  angleDeg: number;
  deductMm: number;
} {
  const {
    location,
    cxMm,
    cyMm,
    distFromFaceMm,
    dEffMm,
    hAtColMm,
    hasOpening,
    offsetXmm,
    offsetYmm,
    widthXmm,
    widthYmm,
  } = params;

  if (!hasOpening || widthXmm <= 0 || widthYmm <= 0) {
    return {
      within6d: false,
      ignoredSmall: false,
      smallHoleWidthEligible: false,
      angleDeg: 0,
      deductMm: 0,
    };
  }

  const dxClear = Math.max(0, Math.abs(offsetXmm) - cxMm / 2 - widthXmm / 2);
  const dyClear = Math.max(0, Math.abs(offsetYmm) - cyMm / 2 - widthYmm / 2);
  const clearDistMm = Math.hypot(dxClear, dyClear);
  const within6d = clearDistMm < 6 * dEffMm;
  if (!within6d) {
    return {
      within6d: false,
      ignoredSmall: false,
      smallHoleWidthEligible: false,
      angleDeg: 0,
      deductMm: 0,
    };
  }

  const maxOpenWidth = Math.max(widthXmm, widthYmm);
  const smallThresh =
    hAtColMm !== undefined
      ? Math.min(Math.min(cxMm, cyMm) / 4, hAtColMm / 2)
      : Math.min(cxMm, cyMm) / 4;
  const smallHoleWidthEligible = maxOpenWidth < smallThresh;

  const refAngle = Math.atan2(offsetYmm, offsetXmm);
  const corners: [number, number][] = [
    [offsetXmm - widthXmm / 2, offsetYmm - widthYmm / 2],
    [offsetXmm + widthXmm / 2, offsetYmm - widthYmm / 2],
    [offsetXmm + widthXmm / 2, offsetYmm + widthYmm / 2],
    [offsetXmm - widthXmm / 2, offsetYmm + widthYmm / 2],
  ];
  let minD = Infinity;
  let maxD = -Infinity;
  for (const [x, y] of corners) {
    const d = normalizeAngleDelta(Math.atan2(y, x), refAngle);
    if (d < minD) minD = d;
    if (d > maxD) maxD = d;
  }
  const subtendedRad = Math.min(Math.PI, Math.max(0, maxD - minD));
  const angleDeg = (subtendedRad * 180) / Math.PI;

  if (distFromFaceMm <= 1e-12) {
    return {
      within6d: true,
      ignoredSmall: false,
      smallHoleWidthEligible,
      angleDeg,
      deductMm: 0,
    };
  }

  const a = distFromFaceMm;
  const xMin = location === 'internal' ? -(cxMm / 2 + a) : -cxMm / 2;
  const xMax = cxMm / 2 + a;
  const yMin = location === 'corner' ? -cyMm / 2 : -(cyMm / 2 + a);
  const yMax = cyMm / 2 + a;

  type Seg = { x1: number; y1: number; x2: number; y2: number };
  const segments: Seg[] = [
    { x1: xMax, y1: yMin, x2: xMax, y2: yMax },
    { x1: xMin, y1: yMax, x2: xMax, y2: yMax },
  ];
  if (location !== 'corner') {
    segments.push({ x1: xMin, y1: yMin, x2: xMax, y2: yMin });
  }
  if (location === 'internal') {
    segments.push({ x1: xMin, y1: yMin, x2: xMin, y2: yMax });
  }

  const rayIntersectParam = (seg: Seg, theta: number): number | null => {
    const rx = Math.cos(theta);
    const ry = Math.sin(theta);
    const dx = seg.x2 - seg.x1;
    const dy = seg.y2 - seg.y1;
    const denom = rx * dy - ry * dx;
    if (Math.abs(denom) < 1e-12) return null;
    const s = (seg.x1 * dy - seg.y1 * dx) / denom;
    const t = (seg.x1 * ry - seg.y1 * rx) / denom;
    if (s > 0 && t >= -1e-9 && t <= 1 + 1e-9) {
      return Math.min(1, Math.max(0, t));
    }
    return null;
  };

  let totalDeduct = 0;
  for (const seg of segments) {
    const tCands: number[] = [0, 1];
    const t1 = rayIntersectParam(seg, refAngle + minD);
    const t2 = rayIntersectParam(seg, refAngle + maxD);
    if (t1 !== null) tCands.push(t1);
    if (t2 !== null) tCands.push(t2);
    tCands.sort((u, v) => u - v);
    const segLen = Math.hypot(seg.x2 - seg.x1, seg.y2 - seg.y1);
    for (let i = 0; i < tCands.length - 1; i++) {
      const tm = 0.5 * (tCands[i] + tCands[i + 1]);
      const px = seg.x1 + tm * (seg.x2 - seg.x1);
      const py = seg.y1 + tm * (seg.y2 - seg.y1);
      const rel = normalizeAngleDelta(Math.atan2(py, px), refAngle);
      if (rel >= minD - 1e-9 && rel <= maxD + 1e-9) {
        totalDeduct += (tCands[i + 1] - tCands[i]) * segLen;
      }
    }
  }

  return {
    within6d: true,
    ignoredSmall: false,
    smallHoleWidthEligible,
    angleDeg,
    deductMm: totalDeduct,
  };
}
