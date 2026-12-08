/** Piecewise-linear sample using physical x (unequal spans and extra critical stations).
 * At a jump, take the right-hand value for exact x; each open side retains its own limit.
 */
export function sampleBeamStations<T extends { x: number }>(rows: T[], x: number, value: (row: T) => number): number {
  if (!rows.length) return 0;
  if (x < rows[0].x) return value(rows[0]);
  let lo = 0, hi = rows.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (rows[mid].x <= x) lo = mid + 1;
    else hi = mid;
  }
  const left = rows[Math.max(0, lo - 1)];
  if (lo === rows.length || left.x === x) return value(left);
  const right = rows[lo];
  const t = (x - left.x) / (right.x - left.x);
  return (1 - t) * value(left) + t * value(right);
}
