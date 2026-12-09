import { isSlabShearRelianceHeld } from '../engine/slabShearReliance';
import { SlabShearHoldNotice } from './SlabShearHold';
import { Printer, X } from 'lucide-react';
import type { ProjectEvaluationResult, ProjectModelState } from '../engine/projectTransferSolver';
import type { MultiStoreyWindResult } from '../engine/projectWindMultiStorey';
import { useBeamStore } from '../store/useBeamStore';
import { useColumnStore } from '../store/useColumnStore';
import { useSlabStore } from '../store/useSlabStore';
import { useWallStore } from '../store/useWallStore';
import { useStairStore } from '../store/useStairStore';
import { usePadFootingStore } from '../store/usePadFootingStore';
import { analyzeBeam } from '../engine/beamSolver';
import { analyzeColumn } from '../engine/columnSolver';
import { analyzeSlab } from '../engine/slabSolver';
import { analyzeWallDesign } from '../engine/wallCapacity';
import { analyzeStairDesign } from '../engine/stairDesign';
import { analyzePadFooting } from '../engine/padFootingSolver';

export function CombinedProjectReportModal({
  open,
  onClose,
  version,
  sha,
  model,
  evalRes,
  multiStoreyRes,
}: {
  open: boolean;
  onClose: () => void;
  version: string;
  sha: string;
  model: ProjectModelState;
  evalRes: ProjectEvaluationResult;
  multiStoreyRes: MultiStoreyWindResult;
}) {
  if (!open) return null;

  const beamRes = analyzeBeam(useBeamStore.getState().inputs);
  const colRes = analyzeColumn(useColumnStore.getState().inputs);
  const slabInputs = useSlabStore.getState().inputs;
  const slabRes = analyzeSlab(slabInputs);
  const slabHeld = isSlabShearRelianceHeld(slabInputs);
  const wallState = useWallStore.getState();
  const wallCap = analyzeWallDesign(wallState.inputs, wallState.bars, wallState.designOptions);
  const stairState = useStairStore.getState();
  const stairExt = analyzeStairDesign(stairState.inputs, stairState.designOptions);
  const pfRes = analyzePadFooting(usePadFootingStore.getState().inputs);

  const ulsEq = evalRes.equilibriumByCase.find((e) => e.caseId === 'ULS1') ?? evalRes.equilibriumByCase[0];

  const rows = [
    {
      code: 'S1',
      name: '樓板 Slab',
      cop: 'HKCP-2020 Cl. 6.1.3 / 7.3.4',
      demand: slabHeld ? 'D2-SLAB-01 · 禁止工程依賴' : `gk+qk=${(slabRes.gkTotalKPa + slabRes.qkKPa).toFixed(2)} kPa · M=${slabRes.maxMomentKNmPerM.toFixed(1)} kNm/m`,
      capacity: slabHeld ? 'ENGINEERING RELIANCE PROHIBITED' : `l/d=${slabRes.deflection.actualSpanOverD.toFixed(1)}/${slabRes.deflection.allowableSpanOverD.toFixed(1)}`,
      status: slabHeld ? 'NOT_ASSESSED' : slabRes.overallStatus,
    },
    {
      code: 'B1/B2',
      name: '梁 Beam',
      cop: 'HKCP-2020 Cl. 6.1.2 / Table 6.3',
      demand: `M+=${beamRes.maxSagging_kNm.toFixed(1)} / M-=${Math.abs(beamRes.maxHogging_kNm).toFixed(1)} kNm · V=${beamRes.maxShear_kN.toFixed(1)} kN`,
      capacity: `As,prov=${beamRes.flexure.As_prov_mm2.toFixed(0)} mm² · l/d=${beamRes.deflection.actualRatio.toFixed(1)}/${beamRes.deflection.allowableRatio.toFixed(1)}`,
      status: beamRes.overallStatus,
    },
    {
      code: 'C1–C4',
      name: '柱 Column',
      cop: 'HKCP-2020 Cl. 6.2.1 / Table 6.14',
      demand: `Gov ${colRes.governingCaseResult.caseId}: N=${colRes.governingCaseResult.N_kN.toFixed(0)} kN · DCR=${colRes.governingCaseResult.dcrExact.toFixed(3)}`,
      capacity: `Shear ${(colRes.governingShearCaseResult ?? colRes.governingCaseResult).shear.status} · ${colRes.governingCaseResult.isSlender ? 'Slender' : 'Short'}`,
      status: colRes.overallStatus,
    },
    {
      code: 'PF1',
      name: '獨立基礎 Pad Footing',
      cop: 'BD Foundations 2017 Cl. 4.2–4.3 / HKCP Cl. 6.7',
      demand: `SLS q=${pfRes.sls.comparedMaxKPa.toFixed(1)}/${pfRes.sls.allowableKPa ?? '—'} kPa`,
      capacity: `Punch ${pfRes.verdicts.ulsPunching} · Stability ${pfRes.verdicts.slidingOverturning}`,
      status: pfRes.blocked ? 'BLOCKED' : pfRes.verdicts.slsBearing === 'FAIL' || pfRes.verdicts.ulsPunching === 'FAIL' ? 'FAIL' : 'PASS',
    },
    {
      code: 'W-01',
      name: '結構牆 Wall',
      cop: 'HKCP-2020 Cl. 6.2.2 / 9.6 / 9.9.3.1',
      demand: wallCap.governingFlexureCase ? `|M|=${wallCap.governingFlexureCase.maxAbsMomentKNm.toFixed(1)} kNm · v=${wallCap.governingShearCase?.shearStressMPa.toFixed(2)} MPa` : 'BLOCKED',
      capacity: wallCap.valid ? `le/t=${wallCap.slendernessRatio.toFixed(1)}/${wallCap.slendernessLimit} · Ncr=${wallCap.ncrGravityRatio.toFixed(3)}` : '—',
      status: wallCap.overallStatus,
    },
    {
      code: 'ST-01',
      name: '樓梯 Staircase',
      cop: 'HKCP-2020 Cl. 6.6 / Table 6.3 / 7.3.4',
      demand: stairExt.valid ? `l_eff=${stairExt.effectiveSpanM.toFixed(2)} m · M=${stairExt.maxMomentKNmPerM.toFixed(1)} kNm/m` : 'BLOCKED',
      capacity: stairExt.valid ? `v/vc=${stairExt.vShearMPa.toFixed(2)}/${stairExt.vcMPa.toFixed(2)} · l/d=${stairExt.actualLD.toFixed(1)}/${stairExt.allowableLD.toFixed(1)}` : '—',
      status: stairExt.overallStatus,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-3 sm:p-6 overflow-y-auto print:static print:inset-auto print:bg-white print:p-0"
      data-testid="combined-report-modal"
    >
      <div className="w-full max-w-4xl rounded-2xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl overflow-hidden print:border-0 print:rounded-none print:bg-white print:text-slate-900 print:shadow-none">
        {/* Toolbar (hidden on print) */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 px-4 py-3 bg-slate-950 print:hidden">
          <div>
            <h2 className="text-sm font-bold text-slate-100">
              跨構件整套屋宇署 A4 計算書聯打預覽 · Combined Multi-Element BD Calculation Package
            </h2>
            <p className="text-[11px] text-slate-400">
              整合工程重力平衡、{multiStoreyRes.storeys} 層風荷載總表與六大構件即時驗算結果
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-md bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500"
            >
              <Printer className="h-3.5 w-3.5" /> 列印整套 A4 PDF / Print
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-700 bg-slate-800 p-1.5 text-slate-300 hover:text-white"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable A4 Body */}
        <div className="p-5 space-y-4 max-h-[80vh] overflow-y-auto print:max-h-none print:overflow-visible print:p-2">
          <header className="border-b-2 border-slate-700 pb-3 print:border-slate-900 flex items-baseline justify-between">
            <div>
              <h1 className="text-lg font-bold">
                HKStructViz v{version} — 香港屋宇署結構計算總包 · Combined BD Calculation Sheet
              </h1>
              <p className="text-xs text-slate-400 print:text-slate-700">
                Project: {model.projectName} ({model.projectId}) · Storeys: {multiStoreyRes.storeys} (H = {multiStoreyRes.totalHeightM.toFixed(1)} m) · CoP Concrete 2013 (2020 Ed.) · DIL 2011 · Wind 2019 · Foundations 2017
              </p>
            </div>
            <span className="font-mono text-xs text-slate-400 print:text-slate-700">{sha}</span>
          </header>

          {/* Section 1: Global Equilibrium & Multi-Storey Wind */}
          <section className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-sky-300 print:text-slate-900">
              01. 全域重力傳遞平衡與多層風荷載總表 · Global Gravity Equilibrium &amp; Wind 2019 Schedule
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2 print:border-slate-300 print:bg-white">
                <div className="text-[10px] text-slate-400 print:text-slate-600">單層 ULS1 總重平衡</div>
                <div className="font-mono font-bold">{ulsEq.totalAppliedDownKN.toFixed(2)} kN</div>
                <div className="text-[10px] text-emerald-400 print:text-slate-700">殘差 {(ulsEq.residualKN ?? 0).toFixed(4)} kN</div>
              </div>
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2 print:border-slate-300 print:bg-white">
                <div className="text-[10px] text-slate-400 print:text-slate-600">DIL Table 3.12 活載折減</div>
                <div className="font-mono font-bold">{multiStoreyRes.dilReductionPct}% ({multiStoreyRes.storeys}F)</div>
                <div className="text-[10px] text-slate-400 print:text-slate-600">總高 {multiStoreyRes.totalHeightM.toFixed(1)} m</div>
              </div>
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2 print:border-slate-300 print:bg-white">
                <div className="text-[10px] text-slate-400 print:text-slate-600">Wind 2019 基底總剪力</div>
                <div className="font-mono font-bold">{multiStoreyRes.totalBaseShearKN.toFixed(2)} kN</div>
                <div className="text-[10px] text-slate-400 print:text-slate-600">偏心 ±{multiStoreyRes.torsionalEccentricityM.toFixed(2)} m</div>
              </div>
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2 print:border-slate-300 print:bg-white">
                <div className="text-[10px] text-slate-400 print:text-slate-600">Wind 2019 總傾覆彎矩</div>
                <div className="font-mono font-bold">{multiStoreyRes.totalOverturningMomentKNm.toFixed(1)} kNm</div>
                <div className="text-[10px] text-slate-400 print:text-slate-600">Eq. 2-1 · Cl. 2.2.2</div>
              </div>
            </div>
          </section>

          {slabHeld && <SlabShearHoldNotice />}

          {/* Section 2: Multi-Storey Ground-Floor Column Summary */}
          <section className="space-y-1.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-sky-300 print:text-slate-900">
              02. 底層柱累積軸力與風載組合 · Ground-Floor Column Load Schedule ({multiStoreyRes.storeys} Storeys)
            </h3>
            <table className="w-full text-xs border-collapse border border-slate-800 print:border-slate-400">
              <thead>
                <tr className="bg-slate-950/80 print:bg-slate-100">
                  <th className="border border-slate-800 print:border-slate-400 px-2 py-1 text-left">柱 Col</th>
                  <th className="border border-slate-800 print:border-slate-400 px-2 py-1 text-right">ΣGk (kN)</th>
                  <th className="border border-slate-800 print:border-slate-400 px-2 py-1 text-right">ΣQk,red (kN)</th>
                  <th className="border border-slate-800 print:border-slate-400 px-2 py-1 text-right">N_SLS (kN)</th>
                  <th className="border border-slate-800 print:border-slate-400 px-2 py-1 text-right">1.4G+1.6Q (kN)</th>
                  <th className="border border-slate-800 print:border-slate-400 px-2 py-1 text-right">Wind V / M</th>
                </tr>
              </thead>
              <tbody>
                {Object.values(multiStoreyRes.columns).map((c) => (
                  <tr key={c.columnId}>
                    <td className="border border-slate-800 print:border-slate-400 px-2 py-1 font-mono font-bold">{c.columnId}</td>
                    <td className="border border-slate-800 print:border-slate-400 px-2 py-1 text-right font-mono">{c.gkTotalKN.toFixed(1)}</td>
                    <td className="border border-slate-800 print:border-slate-400 px-2 py-1 text-right font-mono">{c.qkReducedKN.toFixed(1)}</td>
                    <td className="border border-slate-800 print:border-slate-400 px-2 py-1 text-right font-mono">{c.nSlsGravityKN.toFixed(1)}</td>
                    <td className="border border-slate-800 print:border-slate-400 px-2 py-1 text-right font-mono">{c.nUlsGravityKN.toFixed(1)}</td>
                    <td className="border border-slate-800 print:border-slate-400 px-2 py-1 text-right font-mono">
                      {c.windBaseShearKN.toFixed(1)} kN / {c.windBaseMomentKNm.toFixed(1)} kNm
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* Section 3: All 6 RC Elements Consolidated Verification Schedule */}
          <section className="space-y-1.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-sky-300 print:text-slate-900">
              03. 六大鋼筋混凝土構件即時驗算匯總 · Consolidated 6-Element Verification Summary
            </h3>
            <table className="w-full text-xs border-collapse border border-slate-800 print:border-slate-400">
              <thead>
                <tr className="bg-slate-950/80 print:bg-slate-100">
                  <th className="border border-slate-800 print:border-slate-400 px-2 py-1 text-left">構件 Element</th>
                  <th className="border border-slate-800 print:border-slate-400 px-2 py-1 text-left">規範依據 BD CoP</th>
                  <th className="border border-slate-800 print:border-slate-400 px-2 py-1 text-left">設計需求 Demand</th>
                  <th className="border border-slate-800 print:border-slate-400 px-2 py-1 text-left">承載力／檢核 Capacity</th>
                  <th className="border border-slate-800 print:border-slate-400 px-2 py-1 text-center">判定 Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.code}>
                    <td className="border border-slate-800 print:border-slate-400 px-2 py-1.5 font-semibold">{r.code} {r.name}</td>
                    <td className="border border-slate-800 print:border-slate-400 px-2 py-1.5 text-[11px]">{r.cop}</td>
                    <td className="border border-slate-800 print:border-slate-400 px-2 py-1.5 font-mono text-[11px]">{r.demand}</td>
                    <td className="border border-slate-800 print:border-slate-400 px-2 py-1.5 font-mono text-[11px]">{r.capacity}</td>
                    <td className="border border-slate-800 print:border-slate-400 px-2 py-1.5 text-center font-mono font-bold">{r.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <footer className="text-[10px] text-slate-400 print:text-slate-600 border-t border-slate-800 print:border-slate-300 pt-2">
            HKStructViz v{version} ({sha}) · Pure Static Engineering Calculation Sheet · 正式呈交香港屋宇署（BD）仍須由註冊結構工程師（RSE）獨立覆核並簽署。
          </footer>
        </div>
      </div>
    </div>
  );
}
