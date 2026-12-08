import type { ColumnActionSet, ColumnLoadCase } from '../types/structural';

const finite = (value: unknown): number | null => typeof value === 'number' && Number.isFinite(value) ? value : null;

/** Demand provenance only. No section-capacity calculation, defaults, or load factors. */
export function snapshotColumnActions(lc: ColumnLoadCase): ColumnActionSet[] {
  const identity = { caseId: lc.id, caseLabel: lc.name, caseEnabled: lc.enabled };
  const ends = (['TOP', 'BOTTOM'] as const).map(end => {
    const N = finite(lc.N_kN);
    const Mx = finite(end === 'TOP' ? lc.MxTop_kNm : lc.MxBot_kNm);
    const My = finite(end === 'TOP' ? lc.MyTop_kNm : lc.MyBot_kNm);
    const missing = [N === null ? 'N' : '', Mx === null ? 'Mx' : '', My === null ? 'My' : ''].filter(Boolean);
    return {
      ...identity, sectionId: end, sectionLabel: end === 'TOP' ? '柱頂 / Top end' : '柱底 / Bottom end',
      origin: 'end-input-uniform-N' as const,
      state: !lc.enabled ? 'DISABLED' as const : missing.length ? 'INCOMPLETE' as const : 'MODELLED' as const,
      N_kN: N, Mx_kNm: Mx, My_kNm: My, missing,
      note: '端部 Mx/My 輸入配對；N 假設沿柱均勻。未獨立核實來源同時性，不能從全域極值匯入推斷。 / Paired end inputs with modelled uniform case N; imported global extrema do not establish coincidence.',
    };
  });
  const ss = lc.sameSectionShear;
  if (!ss) return ends;
  const N = finite(ss.reuseCaseN === true ? lc.N_kN : ss.N_kN);
  const Mx = finite(ss.Mx_kNm);
  const My = finite(ss.My_kNm);
  const sectionId = ss.sectionId?.trim() ?? '';
  const missing = [N === null ? 'N' : '', Mx === null ? 'Mx' : '', My === null ? 'My' : '', !sectionId ? 'section ID / 截面 ID' : ''].filter(Boolean);
  return [...ends, {
    ...identity, sectionId, sectionLabel: ss.sectionLabel?.trim() || '未命名截面 / Unnamed section',
    origin: 'engineer-section-input',
    state: !lc.enabled || !ss.enabled ? 'DISABLED' : missing.length ? 'INCOMPLETE' : ss.verified === true ? 'VERIFIED' : 'UNVERIFIED',
    N_kN: N, Mx_kNm: Mx, My_kNm: My, missing,
    note: ss.reuseCaseN === true
      ? '使用者明確選用工況 N；Mx/My 為此截面輸入，已分項，不再乘荷載係數。 / Engineer explicitly reuses case N; signed section moments are already factored.'
      : '使用者獨立輸入此截面 N/Mx/My，已分項，不再乘荷載係數。 / Independent engineer-entered signed factored section actions.',
  }];
}
