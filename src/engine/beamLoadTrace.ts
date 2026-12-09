import type { BeamLoadCaseSummary, BeamUlsCaseTrace, BeamUlsExtremum, BeamUlsSpanTrace, TraceableStep } from '../types/structural';

const n = (v: number) => Number((Math.abs(v) < 1e-10 ? 0 : v).toPrecision(10)).toString();
const ref = {
  codeId: 'BD_CoP_SUC_2013_2020Ed',
  codeTitle: 'Code of Practice for Structural Use of Concrete 2013 (2020 Edition)',
  amendmentStatus: 'Incl. Amendments Feb 2022, Jun 2023 & Apr 2024',
  section: 'Section 5: Structural Analysis', clause: 'Cl. 5.2.5.2 / 5.2.5.4; Cl. 5.2.9.1', pdfPage: 55,
  applicabilityGuard: 'Software direct stiffness / static equilibrium, not a numbered code equation. Uniform EI, no settlement. Only enabled/synthesized cases are considered; not a completeness check of loading arrangements.',
};
type Group = { id: string; title: string; note?: string; lines: string[] };

/** Exact piecewise-linear TDL integrals A=∫q du and J=∫q(x-u)du. */
export function beamTdlIntegrals(s: BeamUlsSpanTrace, x: number): { A: number; J: number } {
  const L = s.lengthM, p = s.tdlPeak_kNm;
  const pieces = s.tdlShape === 'ascending' ? [[0, L, 0, p / L]]
    : s.tdlShape === 'descending' ? [[0, L, p, -p / L]]
    : [[0, L / 2, 0, 2 * p / L], [L / 2, L, p, -2 * p / L]];
  let A = 0, J = 0;
  for (const [lo, hi, q0, slope] of pieces) {
    const t = Math.max(0, Math.min(x, hi) - lo);
    const area = q0 * t + slope * t * t / 2;
    A += area;
    J += (x - lo) * area - q0 * t * t / 2 - slope * t * t * t / 3;
  }
  return { A, J };
}

function tdlWorkedLines(s: BeamUlsSpanTrace, x: number): string[] {
  const L = s.lengthM, p = s.tdlPeak_kNm;
  const pieces = s.tdlShape === 'ascending' ? [[0, L, 0, p / L]]
    : s.tdlShape === 'descending' ? [[0, L, p, -p / L]]
    : [[0, L / 2, 0, 2 * p / L], [L / 2, L, p, -2 * p / L]];
  const lines = [String.raw`q_i(u)=q_{0i}+k_i(u-u_i)`, String.raw`h_i=\max(0,\min(x,v_i)-u_i)`,
    String.raw`A_i=q_{0i}h_i+k_ih_i^2/2`, String.raw`J_i=(x-u_i)A_i-q_{0i}h_i^2/2-k_ih_i^3/3`];
  for (const [i, [lo, hi, q0, k]] of pieces.entries()) {
    const h = Math.max(0, Math.min(x, hi) - lo);
    if (h === 0) continue;
    const area = q0 * h + k * h * h / 2;
    lines.push(String.raw`u_${i + 1}=${n(lo)},\;h_${i + 1}=${n(h)},\;q_{0,${i + 1}}=${n(q0)},\;k_${i + 1}=${n(k)}`,
      String.raw`A_${i + 1}=(${n(q0)})(${n(h)})+(${n(k)})(${n(h)})^2/2`,
      String.raw`A_${i + 1}=${n(area)}\;\mathrm{kN}`,
      String.raw`J_${i + 1}=(${n(x - lo)})(${n(area)})`,
      String.raw`\phantom{J_${i + 1}={}}-(${n(q0)})(${n(h)})^2/2`,
      String.raw`\phantom{J_${i + 1}={}}-(${n(k)})(${n(h)})^3/3`,
      String.raw`J_${i + 1}=${n((x - lo) * area - q0 * h * h / 2 - k * h * h * h / 3)}\;\mathrm{kNm}`);
  }
  return p === 0 ? [String.raw`q_T=0\Rightarrow A_T=J_T=0`] : lines;
}

/** Sagging positive, V=dM/dx; side denotes x−/x+ at discontinuities. */
export function evaluateBeamUlsSpan(s: BeamUlsSpanTrace, x: number, side: BeamUlsExtremum['side'] = 'interior') {
  const { A, J } = beamTdlIntegrals(s, x);
  const a = s.pointLocalXM;
  const passedPoint = a !== null && (x > a + 1e-9 || (Math.abs(x - a) <= 1e-9 && side !== 'left'));
  return {
    M: s.endMomentLeft_kNm + s.reactionLeft_kN * x - s.totalUdl_kNm * x * x / 2 - J - (a === null ? 0 : s.point_kN * Math.max(0, x - a)),
    V: s.reactionLeft_kN - s.totalUdl_kNm * x - A - (passedPoint ? s.point_kN : 0),
  };
}

export function beamUlsCandidates(spans: BeamUlsSpanTrace[]) {
  const out: { x: number; side: BeamUlsExtremum['side']; spanIndex: number; localX: number }[] = [];
  for (const s of spans) {
    const L = s.lengthM;
    const breaks = [0, L];
    if (s.tdlShape === 'symmetric') breaks.push(L / 2);
    if (s.pointLocalXM !== null && s.pointLocalXM > 0 && s.pointLocalXM < L) breaks.push(s.pointLocalXM);
    breaks.sort((a, b) => a - b);
    const add = (x: number, side: BeamUlsExtremum['side']) => out.push({ x: s.startXM + x, side, spanIndex: s.spanIndex, localX: x });
    for (const x of breaks) {
      if (x > 0) add(x, 'left');
      if (x < L) add(x, 'right');
    }
    for (let i = 0; i < breaks.length - 1; i++) {
      const a = breaks[i], b = breaks[i + 1], h = b - a;
      if (h < 1e-10) continue;
      const q = (x: number) => s.totalUdl_kNm + s.tdlPeak_kNm * (s.tdlShape === 'ascending' ? x / L : s.tdlShape === 'descending' ? 1 - x / L : x <= L / 2 ? 2 * x / L : 2 * (1 - x / L));
      const qa = q(a), slope = (q(b) - qa) / h;
      const v = evaluateBeamUlsSpan(s, a, 'right').V;
      const roots: number[] = [];
      if (Math.abs(slope) < 1e-12) {
        if (Math.abs(qa) > 1e-12) roots.push(v / qa);
      } else {
        const disc = qa * qa + 2 * slope * v;
        if (disc >= 0) roots.push((-qa + Math.sqrt(disc)) / slope, (-qa - Math.sqrt(disc)) / slope);
        roots.push(-qa / slope); // interior |V| extrema under signed/uplift loading
      }
      for (const t of roots) if (t > 1e-9 && t < h - 1e-9) add(a + t, 'interior');
    }
  }
  return out;
}

export function populateBeamUlsExtrema(id: string, name: string, trace: BeamUlsCaseTrace) {
  trace.extrema = { sagging: null, hogging: null, shear: null };
  for (const p of beamUlsCandidates(trace.spans)) {
    const r = evaluateBeamUlsSpan(trace.spans[p.spanIndex], p.localX, p.side);
    const make = (value: number, unit: 'kNm' | 'kN'): BeamUlsExtremum => ({ caseId: id, caseName: name, value, absoluteValue: Math.abs(value), unit, xM: p.x, localXM: p.localX, spanIndex: p.spanIndex, side: p.side });
    if (r.M > 1e-8 && r.M > (trace.extrema.sagging?.value ?? 0)) trace.extrema.sagging = make(r.M, 'kNm');
    if (r.M < -1e-8 && r.M < (trace.extrema.hogging?.value ?? 0)) trace.extrema.hogging = make(r.M, 'kNm');
    if (Math.abs(r.V) > 1e-8 && Math.abs(r.V) > (trace.extrema.shear?.absoluteValue ?? 0)) trace.extrema.shear = make(r.V, 'kN');
  }
}

/** Synchronize every case on union of exact critical points + original plotting stations. */
export function unifyBeamUlsStations(cases: BeamLoadCaseSummary[]) {
  const keys = new Map<string, { x: number; side: BeamUlsExtremum['side'] }>();
  const add = (x: number, side: BeamUlsExtremum['side']) => keys.set(`${x.toFixed(9)}:${side}`, { x, side });
  for (const c of cases) {
    for (const p of c.stations) add(p.x, 'interior');
    for (const p of beamUlsCandidates(c.ulsTrace!.spans)) add(p.x, p.side);
  }
  const points = [...keys.values()].sort((a, b) => a.x - b.x || ({ left: 0, interior: 1, right: 2 }[a.side] - { left: 0, interior: 1, right: 2 }[b.side]));
  for (const c of cases) {
    const old = c.stations;
    const spans = c.ulsTrace!.spans;
    const totalL = spans[spans.length - 1].startXM + spans[spans.length - 1].lengthM;
    c.stations = points.map(p => {
      // Physical beam interior only at outer ends; internal support left/right are separate.
      const side = p.x <= 1e-9 ? 'right' : p.x >= totalL - 1e-9 ? 'left' : p.side;
      const s = spans.find(s => p.x < s.startXM + s.lengthM - 1e-9 || (Math.abs(p.x - s.startXM - s.lengthM) <= 1e-9 && side === 'left')) ?? spans[spans.length - 1];
      const r = evaluateBeamUlsSpan(s, Math.max(0, Math.min(s.lengthM, p.x - s.startXM)), side);
      let j = old.findIndex(o => o.x >= p.x - 1e-9);
      if (j < 0) j = old.length - 1;
      const hi = old[j], lo = old[Math.max(0, j - 1)];
      const t = hi.x === lo.x ? 0 : (p.x - lo.x) / (hi.x - lo.x);
      // Metadata comes from the same span/side used to evaluate the actions.
      // A plotting interior row at a jump uses the evaluator's right-hand convention.
      const internalSupport = spans.some(span => span.startXM > 0 && Math.abs(span.startXM - p.x) <= 1e-9);
      const pointJump = cases.some(lc => lc.ulsTrace!.spans.some(span => span.point_kN !== 0 && span.pointLocalXM !== null && Math.abs(span.startXM + span.pointLocalXM - p.x) <= 1e-9));
      const physicalSide = p.x <= 1e-9 || p.x >= totalL - 1e-9 ? side
        : internalSupport || pointJump ? (side === 'left' ? 'left' : 'right') : 'sample';
      return { x: p.x, side: physicalSide as 'left' | 'right' | 'sample', M: r.M, V: r.V, N: c.Nd_kN, deltaMm: lo.deltaMm + t * (hi.deltaMm - lo.deltaMm) };
    });
    c.maxSagging_kNm = c.ulsTrace!.extrema.sagging?.value ?? 0;
    c.maxHogging_kNm = c.ulsTrace!.extrema.hogging?.value ?? 0;
    c.maxShear_kN = c.ulsTrace!.extrema.shear?.absoluteValue ?? 0;
  }
}

export function buildBeamUlsWorkingGroups(params: {
  cases: BeamLoadCaseSummary[]; activeId: string; selfWeight: number; extraG: number; q: number;
  tdlG: number; tdlQ: number; pointG: number; pointQ: number;
  simplySupported: boolean;
}): Group[] {
  const { cases, activeId, selfWeight, extraG, q, tdlG, tdlQ, pointG, pointQ } = params;
  const groups: Group[] = [];
  for (const c of cases) {
    const trace = c.ulsTrace!;
    if (trace.steps.length) for (const s of trace.spans) {
      const L = s.lengthM, a = s.pointLocalXM ?? 0, b = L - a;
      const ca = s.tdlShape === 'ascending' ? 1 / 30 : s.tdlShape === 'descending' ? 1 / 20 : 5 / 96;
      const cb = s.tdlShape === 'ascending' ? 1 / 20 : s.tdlShape === 'descending' ? 1 / 30 : 5 / 96;
      const fA = s.totalUdl_kNm * L * L / 12 + ca * s.tdlPeak_kNm * L * L + s.point_kN * a * b * b / (L * L);
      const fB = -(s.totalUdl_kNm * L * L / 12 + cb * s.tdlPeak_kNm * L * L + s.point_kN * a * a * b / (L * L));
      groups.push({ id: `uls.${c.id}.span.${s.spanIndex}.fixed-load`, title: `${c.name} · 跨 Span ${s.spanIndex + 1} · 固端荷載彎矩 Fixed-end load moments`,
        note: 'CCW+ element end actions; not sagging sign. TDL coefficients are exact integration for specified shape, not numbered CoP equations. 逆時針正；指定三角形精確積分。', lines: [
          String.raw`c_A=${n(ca)},\quad c_B=${n(cb)},\quad b=L-a=${n(b)}\;\mathrm{m}`,
          String.raw`f_A=w_{\mathrm{applied}}L^2/12+c_Aq_{T,peak}L^2+P_dab^2/L^2`,
          String.raw`f_A=(${n(s.totalUdl_kNm)})(${n(L)})^2/12`,
          String.raw`\phantom{f_A={}}+(${n(ca)})(${n(s.tdlPeak_kNm)})(${n(L)})^2`,
          String.raw`\phantom{f_A={}}+(${n(s.point_kN)})(${n(a)})(${n(b)})^2/(${n(L)})^2`,
          String.raw`f_A=${n(fA)}\;\mathrm{kNm}`,
          String.raw`f_B=-[w_{\mathrm{applied}}L^2/12+c_Bq_{T,peak}L^2+P_da^2b/L^2]`,
          String.raw`f_B=-[(${n(s.totalUdl_kNm)})(${n(L)})^2/12`,
          String.raw`\phantom{f_B={}}+(${n(cb)})(${n(s.tdlPeak_kNm)})(${n(L)})^2`,
          String.raw`\phantom{f_B={}}+(${n(s.point_kN)})(${n(a)})^2(${n(b)})/(${n(L)})^2]`,
          String.raw`f_B=${n(fB)}\;\mathrm{kNm}`,
        ] });
    }
    groups.push(...trace.steps.flatMap(step => step.workingGroups ?? []));
    for (const s of trace.spans) {
      const w = s.totalUdl_kNm, L = s.lengthM;
      const centroid = s.tdlShape === 'ascending' ? 2 * L / 3 : s.tdlShape === 'descending' ? L / 3 : L / 2;
      groups.push({ id: `uls.${c.id}.span.${s.spanIndex}.loads`, title: `${c.name} · 跨 Span ${s.spanIndex + 1} · 荷載 Loads`,
        note: `${s.patternLoaded ? '不利滿載 Adverse/loaded' : '最小恆載 Minimum dead/no imposed'}; TDL ${s.tdlShape}; UDL extra already factored 額外均布已分項`, lines: [
          `\\gamma_G=${n(s.gammaG)},\\quad\\gamma_Q=${n(s.gammaQ)}\\quad\\text{(applied)}`,
          `w_{extra,d}=${n(s.extraFactoredUdl_kNm)}\\;\\mathrm{kN/m}`,
          `G_{k,self}=${n(selfWeight)},\\quad G_{k,extra}=${n(extraG)},\\quad Q_k=${n(q)}\\;\\mathrm{kN/m}`,
          `w_{\\mathrm{applied}}=${n(s.gammaG)}(${n(selfWeight)}+${n(extraG)})`,
          `\\phantom{w_{\\mathrm{applied}}={}}+${n(s.gammaQ)}(${n(q)})+(${n(s.extraFactoredUdl_kNm)})`,
          `w_{\\mathrm{applied}}=${n(w)}\\;\\mathrm{kN/m}`,
          `q_{T,peak}=${n(s.gammaG)}(${n(tdlG)})+${n(s.gammaQ)}(${n(tdlQ)})`,
          `q_{T,peak}=${n(s.tdlPeak_kNm)}\\;\\mathrm{kN/m}`,
          `W_U=${n(w)}(${n(L)})=${n(w * L)}\\;\\mathrm{kN}`,
          `W_T=\\tfrac12(${n(s.tdlPeak_kNm)})(${n(L)})=${n(s.tdlPeak_kNm * L / 2)}\\;\\mathrm{kN}`,
          `\\bar x_T=${n(centroid)}\\;\\mathrm{m}`,
          ...(s.pointLocalXM === null ? [`P_d=0\\;\\mathrm{kN}\\quad\\text{(this span)}`] : [
            `P_d=${n(s.gammaG)}(${n(pointG)})+${n(s.gammaQ)}(${n(pointQ)})+(${n(s.point_kN - s.gammaG * pointG - s.gammaQ * pointQ)})`,
            `P_d=${n(s.point_kN)}\\;\\mathrm{kN},\\quad a=${n(s.pointLocalXM)}\\;\\mathrm{m}`,
          ]),
        ] });
      groups.push({ id: `uls.${c.id}.span.${s.spanIndex}.equilibrium`, title: `${c.name} · 跨 Span ${s.spanIndex + 1} · 平衡 Equilibrium`, note: '正彎矩為下緣受拉；V=dM/dx。Sagging positive; local x from span left. End moments are solved/redistributed values, not SS coefficients.', lines: [
        `M_A=${n(s.endMomentLeft_kNm)},\\quad M_B=${n(s.endMomentRight_kNm)}\\;\\mathrm{kNm}`,
        `R_A=\\frac{M_B-M_A+W_U L/2+W_T(L-\\bar x_T)+P_d(L-a)}{L}`,
        `R_A=\\frac{${n(s.endMomentRight_kNm)}-(${n(s.endMomentLeft_kNm)})}{${n(L)}}`,
        `\\phantom{R_A={}}+\\frac{${n(w * L)}(${n(L / 2)})+${n(s.tdlPeak_kNm * L / 2)}(${n(L - centroid)})}{${n(L)}}`,
        `\\phantom{R_A={}}+\\frac{${n(s.point_kN)}(${n(L - (s.pointLocalXM ?? 0))})}{${n(L)}}=${n(s.reactionLeft_kN)}\\;\\mathrm{kN}`,
        `R_B=${n(s.totalVerticalLoad_kN)}-(${n(s.reactionLeft_kN)})=${n(s.reactionRight_kN)}\\;\\mathrm{kN}`,
        `A_T(x)=\\int_0^x q_T(u)\\,du`,
        `J_T(x)=\\int_0^x q_T(u)(x-u)\\,du`,
        `V(x)=R_A-w_{\\mathrm{applied}}x-A_T(x)-P_d H(x-a)`,
        `M(x)=M_A+R_Ax-w_{\\mathrm{applied}}x^2/2-J_T(x)-P_d\\langle x-a\\rangle`,
      ] });
    }
    const sumR = c.reactions_kN.reduce((a, b) => a + b, 0), sumW = trace.spans.reduce((a, s) => a + s.totalVerticalLoad_kN, 0);
    groups.push({ id: `uls.${c.id}.global`, title: `${c.name} · 整體豎向平衡 Global equilibrium`, lines: [
      `\\sum R=${c.reactions_kN.map(r => `(${n(r)})`).join('+')}`, `\\sum R=${n(sumR)}\\;\\mathrm{kN}`,
      `\\sum W=${n(sumW)}\\;\\mathrm{kN}`, `\\sum R-\\sum W=${n(sumR - sumW)}\\;\\mathrm{kN}`,
    ] });
    for (const [kind, e] of Object.entries(trace.extrema)) {
      if (!e) { groups.push({ id: `uls.${c.id}.${kind}`, title: `${c.name} · ${kind === 'hogging' ? '無負彎矩 No hogging' : kind === 'sagging' ? '無正彎矩 No sagging' : '無剪力 No shear'}`, lines: [`${kind === 'shear' ? '|V|' : kind === 'hogging' ? 'M^-' : 'M^+'}=0`], note: '無相應非零內力，不指派虛構位置。No nonzero action; no fictitious location.' }); continue; }
      const s = trace.spans[e.spanIndex], x = e.localXM, t = beamTdlIntegrals(s, x), a = s.pointLocalXM;
      const passed = a !== null && (x > a + 1e-9 || (Math.abs(x - a) <= 1e-9 && e.side !== 'left'));
      const label = kind === 'shear' ? '|V|' : kind === 'sagging' ? 'M+' : 'M−';
      groups.push({ id: `uls.${c.id}.${kind}`, title: `${c.name} · ${label} · 跨 Span ${e.spanIndex + 1}`, note: `全梁 x=${n(e.xM)} m; ${e.side === 'left' ? '左側 x− / left limit' : e.side === 'right' ? '右側 x+ / right limit' : '跨內 interior (V=0 for M extrema)'}; exact piecewise load integration 精確分段積分`, lines: [
        `x_{local}=${n(x)}\\;\\mathrm{m}`,
        ...tdlWorkedLines(s, x),
        `A_T=${n(t.A)}\\;\\mathrm{kN},\\quad J_T=${n(t.J)}\\;\\mathrm{kNm}`,
        ...(kind !== 'shear' && e.side === 'interior' ? [
          String.raw`V(x)=0\quad\text{(interior moment extremum)}`,
          String.raw`${n(s.reactionLeft_kN)}-(${n(s.totalUdl_kNm)})(${n(x)})`,
          String.raw`\phantom{V={}}-(${n(t.A)})-(${n(passed ? s.point_kN : 0)})=${n(evaluateBeamUlsSpan(s, x, e.side).V)}\;\mathrm{kN}`,
        ] : []),
        ...(kind === 'shear' ? [`V=${n(s.reactionLeft_kN)}-(${n(s.totalUdl_kNm)})(${n(x)})`, `\\phantom{V={}}-(${n(t.A)})-(${n(passed ? s.point_kN : 0)})=${n(e.value)}\\;\\mathrm{kN}`, `|V|=${n(e.absoluteValue)}\\;\\mathrm{kN}`] : [
          `M=${n(s.endMomentLeft_kNm)}+(${n(s.reactionLeft_kN)})(${n(x)})`,
          `\\phantom{M={}}-(${n(s.totalUdl_kNm)})(${n(x)})^2/2`,
          `\\phantom{M={}}-(${n(t.J)})-(${n(s.point_kN)})(${n(a === null ? 0 : Math.max(0, x - a))})`,
          `M=${n(e.value)}\\;\\mathrm{kNm}`,
        ]),
      ] });
    }
    if (params.simplySupported && trace.spans.length === 1 && trace.spans[0].tdlPeak_kNm === 0 && trace.spans[0].point_kN === 0) {
      const s = trace.spans[0];
      groups.push({ id: `uls.${c.id}.ss-check`, title: `${c.name} · 簡支純均布手算 SS pure UDL hand check`, note: '只適用於本簡支純均布工況；不是一般連續／固定端模型。Only this SS pure UDL case, not general fixed/continuous loading.', lines: [
        `x=L/2=${n(s.lengthM / 2)}\\;\\mathrm{m}`,
        `M_{mid}=w_{\\mathrm{applied}}L^2/8`, `=${n(s.totalUdl_kNm)}(${n(s.lengthM)})^2/8=${n(s.totalUdl_kNm * s.lengthM ** 2 / 8)}\\;\\mathrm{kNm}`,
        `|V|=|w_{\\mathrm{applied}}L/2|=${n(Math.abs(s.totalUdl_kNm * s.lengthM / 2))}\\;\\mathrm{kN}`,
      ] });
    }
  }
  const selected = cases.find(c => c.id === activeId);
  groups.unshift({ id: 'uls.selection', title: '設計包絡讀法 · Reading the design envelope', note: selected ? `顯示 Display: ${selected.name}; 截面設計仍按全部已啟用工況包絡 Section design still uses ALL enabled cases.` : '顯示 Display: envelope 包絡；包絡不是單一平衡工況 Envelope is not one equilibrium load case.', lines: [] });
  for (const kind of ['sagging', 'hogging', 'shear'] as const) {
    const all = cases.map(c => c.ulsTrace!.extrema[kind]).filter((e): e is BeamUlsExtremum => e !== null);
    const gov = all.sort((a, b) => b.absoluteValue - a.absoluteValue)[0];
    groups.push({ id: `uls.envelope.${kind}`, title: `設計包絡 Design envelope · ${kind === 'shear' ? '|V|' : kind === 'hogging' ? 'M−' : 'M+'}${gov ? ` · ${gov.caseName}` : ''}`, note: gov ? `跨 Span ${gov.spanIndex + 1}; ${gov.side}; 見該工況平衡 See case equilibrium above.` : '無相應非零內力；不指派位置。No nonzero action / no location.', lines: gov ? [`${kind === 'shear' ? '|V|' : kind === 'hogging' ? 'M^-' : 'M^+'}=${n(kind === 'shear' ? gov.absoluteValue : gov.value)}\\;\\mathrm{${gov.unit}}`, `x=${n(gov.xM)}\\;\\mathrm{m}`] : [`${kind === 'shear' ? '|V|' : kind === 'hogging' ? 'M^-' : 'M^+'}=0`] });
  }
  return groups;
}

export function beamUlsDsmStep(id: string, groups: Group[]): TraceableStep {
  return { stepId: `beam.uls.${id}.dsm`, category: 'LOAD', title: '直接剛度分析 / Direct stiffness', titleEn: 'Direct stiffness analysis', symbol: 'EIθ', value: 'K(EIθ)=F', unit: '-', formulaKind: 'numerical', sourcePages: [41, 43], formulaLatex: 'K(EI\\theta)=F', substitutionLatex: '', workingGroups: groups, status: 'INFO', copSource: ref };
}
