/**
 * Solid slab longitudinal shear: BD Concrete 2013 (2020 Ed.), Table 6.3
 * Notes 1–3, printed p.49 / PDF p.63. Not the legacy shared helper.
 * AsEffective is PROVIDED tension steel continuing >= d beyond the section,
 * or anchored/curtailed at the support per Cl.6.1.2.5(c), NOT As required.
 */
export function calculateSlabTable63(params: {
  fcu: number; AsEffectiveMm2: number; bMm: number; dMm: number;
  /** True only for actually provided qualifying minimum links (Table 6.2 Note 2). */
  qualifyingMinimumLinks?: boolean;
}) {
  const { fcu, AsEffectiveMm2, bMm, dMm, qualifyingMinimumLinks = false } = params;
  if (![fcu, AsEffectiveMm2, bMm, dMm].every(Number.isFinite) || fcu <= 0 || AsEffectiveMm2 < 0 || bMm <= 0 || dMm <= 0) {
    throw new Error('Invalid solid-slab Table 6.3 section or reinforcement');
  }
  const rhoRawPct = 100 * AsEffectiveMm2 / (bMm * dMm);
  // <=0.15 row and >=3 row of Table 6.3; explicit limits, no hidden geometry clamping.
  const rhoPct = Math.min(3, Math.max(0.15, rhoRawPct));
  const depthRaw = (400 / dMm) ** 0.25;
  const depthFloor = qualifyingMinimumLinks ? 1 : 0.67;
  const depthFactor = Math.max(depthFloor, depthRaw);
  const fcuShear = Math.min(fcu, 80);
  // Note 3 enhancement applies above C25 only.
  const strengthFactor = fcuShear > 25 ? (fcuShear / 25) ** (1 / 3) : 1;
  const vcMPa = 0.79 / 1.25 * rhoPct ** (1 / 3) * depthFactor * strengthFactor;
  return { rhoRawPct, rhoPct, depthRaw, depthFloor, depthFactor, fcuShear, strengthFactor, vcMPa };
}

/** Table 6.8 uses strict inequalities: equality does not earn a no-links PASS.
 * Exact unrounded equality is exposed; v=vc goes to review/minimum links,
 * v=vc,links+vr goes conservatively to designed links. Cl.6.1.3.5(a) permits v=vmax.
 */
export function classifySolidSlabShear(p: {
  v: number; vcNoLinks: number; vcWithLinks: number; vr: number; vmax: number;
  hMm: number; anchorageConfirmed: boolean;
}) {
  const boundaryReview = p.v === p.vcNoLinks || p.v === p.vcWithLinks + p.vr;
  const regime = p.v > p.vmax ? 'CRUSHING' as const
    : p.v < p.vcNoLinks ? 'NO_LINKS' as const
    : p.v < p.vcWithLinks + p.vr ? 'MINIMUM_LINKS_REQUIRED' as const
    : 'DESIGNED_LINKS_REQUIRED' as const;
  const status = p.v > p.vmax || (p.v >= p.vcNoLinks && p.hMm < 200) ? 'FAIL' as const
    : p.v >= p.vcNoLinks || !p.anchorageConfirmed ? 'WARN' as const : 'PASS' as const;
  return { regime, status, boundaryReview };
}

/**
 * Ribbed / waffle slab rib shear: BD Concrete 2013 (2020 Ed.), Cl. 6.1.4.4(g)
 * (printed p.62 / PDF p.76): "No shear reinforcement is required when v is less than vc."
 * Exact equality v === vc does NOT earn a no-links PASS; unlinked ribs with v >= vc require
 * rib shear links or solid-head enlargement (WARN), while v > vmax is CRUSHING FAIL.
 */
export function classifyRibShear(p: {
  v: number; vcNoLinks: number; vcWithLinks: number; vr: number; vmax: number;
  anchorageConfirmed: boolean;
}) {
  const boundaryReview = p.v === p.vcNoLinks || p.v === p.vcWithLinks + p.vr;
  const regime = p.v > p.vmax ? 'CRUSHING' as const
    : p.v < p.vcNoLinks ? 'NO_LINKS' as const
    : p.v < p.vcWithLinks + p.vr ? 'MINIMUM_LINKS_REQUIRED' as const
    : 'DESIGNED_LINKS_REQUIRED' as const;
  const status = p.v > p.vmax ? 'FAIL' as const
    : p.v >= p.vcNoLinks || !p.anchorageConfirmed ? 'WARN' as const
    : 'PASS' as const;
  return { regime, status, boundaryReview };
}
