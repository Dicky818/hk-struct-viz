import type { Language } from '../types/structural';

export interface UiStrings {
  appSubtitle: string;
  navBeam: string;
  navColumn: string;
  navSlab: string;
  navWall: string;
  navStaircase: string;
  btnImport: string;
  btnExport: string;
  btnShare: string;
  btnCopied: string;
  btnPrint: string;
  btnChangelog: string;
  importError: string;
  sharePrompt: string;
  // KPI strip
  kpiMoment: string;
  kpiAsReqProv: string;
  kpiShearLinks: string;
  kpiDeflection: string;
  // 3D Toolbar
  modeRebar: string;
  modeDeformed: string;
  modeHeatmap: string;
  toggleNeutralAxis: string;
  toggleLoadArrows: string;
  // 3D Legend
  legendLowStress: string;
  legendHighUtil: string;
  legendOverlimit: string;
  legendTensionBar: string;
  legendCompBar: string;
  legendShearLink: string;
  legendTdl: string;
  legendPointLoad: string;
  // Sidebar sections
  secPresets: string;
  secSupportGeom: string;
  secMaterialRebar: string;
  secAsProv: string;
  secLoads: string;
  // Support types
  supSimply: string;
  supCantilever: string;
  supContinuous: string;
  spanCountLabel: string;
  spanSuffix: string;
  totalLengthBadge: string;
  // Geometry labels
  lblSpanEach: string;
  lblSpanSingle: string;
  lblWidth: string;
  lblDepth: string;
  lblCover: string;
  // Materials & Bars
  lblConcreteGrade: string;
  lblMainSteelGrade: string;
  lblLinkSteelGrade: string;
  lblMainBarDia: string;
  lblCompBarDia: string;
  lblLinkDia: string;
  // As,prov controls
  modeAuto: string;
  modeManual: string;
  lblMainBarCount: string;
  lblCompBarCount: string;
  lblAsReq: string;
  lblAsProv: string;
  lblAsMin: string;
  lblAsPrime: string;
  lblPass: string;
  lblInsufficient: string;
  // Loads
  chkSelfWeight: string;
  subUdl: string;
  lblUdlGk: string;
  lblUdlQk: string;
  subTdl: string;
  lblTdlShape: string;
  tdlSymmetric: string;
  tdlAscending: string;
  tdlDescending: string;
  lblTdlGkPeak: string;
  lblTdlQkPeak: string;
  subPointLoad: string;
  lblPointGk: string;
  lblPointQk: string;
  lblPointPos: string;
  subAxialRedist: string;
  lblAxial: string;
  lblRedist: string;
  // Force Diagrams
  hoverPrompt: string;
  hoverSectionPos: string;
  bmdTitle: string;
  sfdTitle: string;
  afdTitle: string;
  // CoP Drawer
  copHeaderTitle: string;
  copHeaderSubtitle: string;
  copFormulaTitle: string;
  copSubstTitle: string;
  copSourcePrefix: string;
  copAmendmentPrefix: string;
  copLocationPrefix: string;
  copPageFormat: (p: number) => string;
  copGuardPrefix: string;
  // Changelog Modal
  clTitle: string;
  clSubtitlePrefix: string;
  clBuildHash: string;
  clCloseLabel: string;
  clCopImpact: string;
  clCopBaseline: string;
  clAdded: string;
  clChanged: string;
  clFixed: string;
  clRemoved: string;
  // Presets
  presets: Record<string, { label: string; desc: string }>;
}

export const UI_STRINGS: Record<Language, UiStrings> = {
  'zh-HK': {
    appSubtitle: '香港屋宇署 CoP 互動式 3D 結構分析平台',
    navBeam: 'Beam 梁',
    navColumn: 'Column 柱 (規劃中)',
    navSlab: 'Slab 樓板 (規劃中)',
    navWall: 'Wall 牆 (規劃中)',
    navStaircase: 'Staircase 樓梯 (規劃中)',
    btnImport: '匯入',
    btnExport: '匯出',
    btnShare: '分享參數',
    btnCopied: '已複製連結',
    btnPrint: '列印 BD 計算書',
    btnChangelog: '更新日誌',
    importError: '無法讀取專案檔案，請確認為有效的 .hkstruct.json 格式。',
    sharePrompt: '複製以下分享網址（含所有參數）：',
    kpiMoment: '主控彎矩 MEd / Mu',
    kpiAsReqProv: '配筋 As,req / As,prov',
    kpiShearLinks: '抗剪箍筋 (Cl. 6.1.2.5)',
    kpiDeflection: '跨高比 L/d (Cl. 7.3.4)',
    modeRebar: '3D 鋼筋籠',
    modeDeformed: '放大變形',
    modeHeatmap: '應力雲圖',
    toggleNeutralAxis: '中性軸平面',
    toggleLoadArrows: '荷載箭頭',
    legendLowStress: '低應力 (<50%)',
    legendHighUtil: '高利用率 (50–90%)',
    legendOverlimit: '超限 (>100%)',
    legendTensionBar: '受拉主筋',
    legendCompBar: '受壓／架立筋',
    legendShearLink: '抗剪箍筋',
    legendTdl: 'TDL 三角荷載',
    legendPointLoad: '集中荷載 P',
    secPresets: '香港常見工程預設 (Presets)',
    secSupportGeom: '支承系統與幾何參數',
    secMaterialRebar: '材料與 HKCP-2020 鋼筋規格',
    secAsProv: '實配鋼筋面積校核 (As,prov)',
    secLoads: '荷載設定 (UDL / TDL / Point Load)',
    supSimply: '簡支梁',
    supCantilever: '懸臂梁',
    supContinuous: '連續梁',
    spanCountLabel: '連續跨數 (2–5 段)',
    spanSuffix: '跨',
    totalLengthBadge: '總跨長',
    lblSpanEach: '單跨跨度 L (每跨)',
    lblSpanSingle: '有效跨度 L',
    lblWidth: '梁寬 b',
    lblDepth: '梁總深 h',
    lblCover: '名義保護層 Cover',
    lblConcreteGrade: '混凝土等級 fcu',
    lblMainSteelGrade: '主筋鋼材級別 fy',
    lblLinkSteelGrade: '箍筋鋼材級別 fyv',
    lblMainBarDia: '受拉主筋 φ (CS2)',
    lblCompBarDia: '受壓／架立筋 φ′',
    lblLinkDia: '抗剪箍筋 φv (CS2)',
    modeAuto: '自動優化配筋',
    modeManual: '自訂支數 (As,prov)',
    lblMainBarCount: '受拉主筋支數',
    lblCompBarCount: '受壓／架立筋支數',
    lblAsReq: '需配 As,req',
    lblAsProv: '實配 As,prov',
    lblAsMin: '最小 As,min',
    lblAsPrime: '受壓 As′,prov',
    lblPass: '足夠 PASS',
    lblInsufficient: '不足 FAIL',
    chkSelfWeight: '計入梁自重',
    subUdl: '均布荷載 UDL (CoP DIL 2011)',
    lblUdlGk: 'UDL 附加恆載 Gk',
    lblUdlQk: 'UDL 活載 Qk',
    subTdl: '三角形分佈荷載 TDL (雙向板／土水壓)',
    lblTdlShape: 'TDL 分佈形狀',
    tdlSymmetric: '對稱三角形 (0→峰→0)',
    tdlAscending: '左 0 → 右峰值',
    tdlDescending: '左峰值 → 右 0',
    lblTdlGkPeak: 'TDL 峰值恆載 Gk,peak',
    lblTdlQkPeak: 'TDL 峰值活載 Qk,peak',
    subPointLoad: '集中荷載 Point Load (可調位置)',
    lblPointGk: '集中恆載 Pk,G',
    lblPointQk: '集中活載 Pk,Q',
    lblPointPos: '集中荷載位置 x_P',
    subAxialRedist: '軸力與彎矩重分佈',
    lblAxial: '服務軸向力 Nk (+壓 / -拉)',
    lblRedist: '支座彎矩重分佈 (Cl. 5.2.9)',
    hoverPrompt: '滑鼠移至下方任一內力圖即可聯動 3D 切面檢視',
    hoverSectionPos: '剖面位置',
    bmdTitle: '彎矩圖 BMD (kNm · 受拉側向下)',
    sfdTitle: '剪力圖 SFD (kN · d 臨界截面)',
    afdTitle: '軸力圖 AFD (kN · +壓 / -拉)',
    copHeaderTitle: '屋宇署 CoP 公式溯源檢核',
    copHeaderSubtitle: 'HKCP-2020 (CoP Concrete 2013 + 2022–2024 修訂)',
    copFormulaTitle: '規範標準公式',
    copSubstTitle: '當前參數數值代入',
    copSourcePrefix: '出處：',
    copAmendmentPrefix: '修訂基準：',
    copLocationPrefix: '位置：',
    copPageFormat: (p: number) => `（官方 PDF 第 ${p} 頁）`,
    copGuardPrefix: '適用條件／注意：',
    clTitle: '版本歷史與更新總結（Release Changelog）',
    clSubtitlePrefix: '單一事實來源',
    clBuildHash: '構建雜湊',
    clCloseLabel: '關閉版本日誌',
    clCopImpact: 'CoP 計算變動',
    clCopBaseline: '規範基準：',
    clAdded: '新增功能 (Added)',
    clChanged: '優化與更新 (Optimized & Changed)',
    clFixed: '錯誤修正 (Fixed)',
    clRemoved: '移除項目 (Removed)',
    presets: {
      residential: {
        label: '住宅標準跨梁 (C35 · UDL+TDL)',
        desc: 'CoP DIL Class 1 住宅次梁，6.00m 簡支，含雙向板對稱 TDL',
      },
      officeContinuous: {
        label: '商廈三跨連續梁 (C45 · 3 Spans)',
        desc: 'CoP DIL Class 2 辦公室主梁，3×7.50m 連續，含可調位置集中荷載',
      },
      cantileverBalcony: {
        label: '外挑懸臂露台梁 (C40 · Cantilever)',
        desc: '2.80m 懸臂梁承托露台均布荷載及端點護欄集中荷載',
      },
      transferC80: {
        label: '高強混凝土重載梁 (C80 · K′=0.094)',
        desc: '測試 HKCP-2020 C70–C100 強度分檔、禁止重分佈及 vmax=7.0 MPa',
      },
    },
  },
  en: {
    appSubtitle: 'HK Buildings Department CoP Interactive 3D Structural Platform',
    navBeam: 'Beam',
    navColumn: 'Column (Planned)',
    navSlab: 'Slab (Planned)',
    navWall: 'Wall (Planned)',
    navStaircase: 'Staircase (Planned)',
    btnImport: 'Import',
    btnExport: 'Export',
    btnShare: 'Share URL',
    btnCopied: 'Copied',
    btnPrint: 'Print BD Calc',
    btnChangelog: 'Changelog',
    importError: 'Failed to load project file. Please select a valid .hkstruct.json file.',
    sharePrompt: 'Copy shareable URL (includes all parameters):',
    kpiMoment: 'Governing MEd / Mu',
    kpiAsReqProv: 'Steel As,req / As,prov',
    kpiShearLinks: 'Shear Links (Cl. 6.1.2.5)',
    kpiDeflection: 'Span/Depth L/d (Cl. 7.3.4)',
    modeRebar: '3D Rebar Cage',
    modeDeformed: 'Deformed Shape',
    modeHeatmap: 'Stress Heatmap',
    toggleNeutralAxis: 'Neutral Axis Plane',
    toggleLoadArrows: 'Load Arrows',
    legendLowStress: 'Low (<50%)',
    legendHighUtil: 'High Util (50–90%)',
    legendOverlimit: 'Exceeds (>100%)',
    legendTensionBar: 'Tension Bars',
    legendCompBar: 'Comp./Hanger Bars',
    legendShearLink: 'Shear Links',
    legendTdl: 'TDL Triangular',
    legendPointLoad: 'Point Load P',
    secPresets: 'HK Typical Beam Presets',
    secSupportGeom: 'Support System & Geometry',
    secMaterialRebar: 'Materials & HKCP-2020 Rebar',
    secAsProv: 'Provided Steel Check (As,prov)',
    secLoads: 'Loads (UDL / TDL / Point Load)',
    supSimply: 'Simply Supp.',
    supCantilever: 'Cantilever',
    supContinuous: 'Continuous',
    spanCountLabel: 'Continuous Spans (2–5)',
    spanSuffix: ' Spans',
    totalLengthBadge: 'Total L',
    lblSpanEach: 'Span Length L (each)',
    lblSpanSingle: 'Effective Span L',
    lblWidth: 'Beam Width b',
    lblDepth: 'Overall Depth h',
    lblCover: 'Nominal Cover',
    lblConcreteGrade: 'Concrete Grade fcu',
    lblMainSteelGrade: 'Main Steel Grade fy',
    lblLinkSteelGrade: 'Shear Link Grade fyv',
    lblMainBarDia: 'Tension Bar φ (CS2)',
    lblCompBarDia: 'Comp./Top Bar φ′',
    lblLinkDia: 'Shear Link φv (CS2)',
    modeAuto: 'Auto Optimize',
    modeManual: 'Manual (As,prov)',
    lblMainBarCount: 'Tension Bar Count',
    lblCompBarCount: 'Comp./Top Bar Count',
    lblAsReq: 'As,req',
    lblAsProv: 'As,prov',
    lblAsMin: 'As,min',
    lblAsPrime: 'As′,prov',
    lblPass: 'OK PASS',
    lblInsufficient: 'LOW FAIL',
    chkSelfWeight: 'Self-Weight',
    subUdl: 'Uniformly Distributed Load (UDL)',
    lblUdlGk: 'UDL Extra Dead Gk',
    lblUdlQk: 'UDL Imposed Qk',
    subTdl: 'Triangular Distributed Load (TDL)',
    lblTdlShape: 'TDL Profile Shape',
    tdlSymmetric: 'Symmetric (0→Peak→0)',
    tdlAscending: 'Ascending (0→Peak)',
    tdlDescending: 'Descending (Peak→0)',
    lblTdlGkPeak: 'TDL Peak Dead Gk,peak',
    lblTdlQkPeak: 'TDL Peak Imposed Qk,peak',
    subPointLoad: 'Movable Point Load',
    lblPointGk: 'Point Dead Pk,G',
    lblPointQk: 'Point Imposed Pk,Q',
    lblPointPos: 'Point Load Position x_P',
    subAxialRedist: 'Axial Force & Redistribution',
    lblAxial: 'Service Axial Nk (+Comp/-Tens)',
    lblRedist: 'Moment Redistribution (Cl. 5.2.9)',
    hoverPrompt: 'Hover over any diagram below to sync 3D cutting plane',
    hoverSectionPos: 'Section',
    bmdTitle: 'Bending Moment BMD (kNm · Tension Down)',
    sfdTitle: 'Shear Force SFD (kN · Critical d Zone)',
    afdTitle: 'Axial Force AFD (kN · +Comp / -Tens)',
    copHeaderTitle: 'HK BD CoP Formula Provenance',
    copHeaderSubtitle: 'HKCP-2020 (CoP Concrete 2013 + 2022–2024 Amend.)',
    copFormulaTitle: 'Code Standard Formula',
    copSubstTitle: 'Live Numerical Substitution',
    copSourcePrefix: 'Source: ',
    copAmendmentPrefix: 'Amendments: ',
    copLocationPrefix: 'Location: ',
    copPageFormat: (p: number) => ` (Official PDF p. ${p})`,
    copGuardPrefix: 'Applicability / Note: ',
    clTitle: 'Release History & Changelog',
    clSubtitlePrefix: 'Single Source of Truth',
    clBuildHash: 'Build SHA',
    clCloseLabel: 'Close Changelog',
    clCopImpact: 'CoP Calc Impact',
    clCopBaseline: 'Code Baseline: ',
    clAdded: 'Added',
    clChanged: 'Optimized & Changed',
    clFixed: 'Fixed',
    clRemoved: 'Removed',
    presets: {
      residential: {
        label: 'Residential Beam (C35 · UDL+TDL)',
        desc: 'CoP DIL Class 1 residential secondary beam, 6.00m SS with symmetric slab TDL',
      },
      officeContinuous: {
        label: 'Office 3-Span Continuous (C45)',
        desc: 'CoP DIL Class 2 office main beam, 3×7.50m continuous with movable point load',
      },
      cantileverBalcony: {
        label: 'Cantilever Balcony Beam (C40)',
        desc: '2.80m cantilever beam supporting balcony slab UDL and parapet point load',
      },
      transferC80: {
        label: 'High-Strength Heavy Beam (C80)',
        desc: 'Tests HKCP-2020 C70–C100 tier (K′=0.094, no redistribution, vmax=7.0 MPa)',
      },
    },
  },
};
