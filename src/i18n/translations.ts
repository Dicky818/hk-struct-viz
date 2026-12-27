import type { Language } from '../types/structural';

export interface UiStrings {
  appSubtitle: string;
  navBeam: string;
  navColumn: string;
  navSlab: string;
  navWall: string;
  navStaircase: string;
  navPadFooting: string;
  navPileCap: string;
  navProject: string;
  btnImport: string;
  btnExport: string;
  btnShare: string;
  btnCopied: string;
  btnPrint: string;
  btnChangelog: string;
  btnManual: string;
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

const BILINGUAL_STRINGS: UiStrings = {
  appSubtitle: '香港屋宇署 CoP 互動式 3D 結構分析平台 · HK BD CoP 3D Structural Platform',
  navBeam: '梁 Beam',
  navColumn: '柱 Column',
  navSlab: '樓板 Slab',
  navWall: '剪力牆 Wall',
  navStaircase: '樓梯 Staircase',
  navPadFooting: '獨立基礎 Pad Footing',
  navPileCap: '樁承台 Pile Cap',
  navProject: '工程模型 Project',
  btnImport: '匯入 JSON · Import',
  btnExport: '匯出 Export',
  btnShare: '分享 Share',
  btnCopied: '已複製 Copied',
  btnPrint: '列印 Print BD',
  btnChangelog: '更新日誌 Changelog',
  btnManual: '說明書 Manual PDF',
  importError: '無法讀取專案檔案，請確認為有效的 .hkstruct.json 格式。 / Failed to load valid .hkstruct.json file.',
  sharePrompt: '複製以下分享網址（含所有參數） / Copy shareable URL:',
  kpiMoment: '包絡彎矩 Gov. MEd / Mu',
  kpiAsReqProv: '配筋 As,req / As,prov',
  kpiShearLinks: '抗剪箍筋 Shear Links (Cl. 6.1.2.5)',
  kpiDeflection: '跨高比 Span/Depth L/d (Cl. 7.3.4)',
  modeRebar: '3D 鋼筋籠 Rebar',
  modeDeformed: '變形 Deformed',
  modeHeatmap: '雲圖 Heatmap',
  toggleNeutralAxis: '中性軸 NA',
  toggleLoadArrows: '荷載箭頭 Loads',
  legendLowStress: '低應力 Low (<50%)',
  legendHighUtil: '高利用 Util (50–90%)',
  legendOverlimit: '超限 Fail (>100%)',
  legendTensionBar: '受拉主筋 Tension',
  legendCompBar: '受壓／架立筋 Comp.',
  legendShearLink: '抗剪箍筋 Links',
  legendTdl: '三角荷載 TDL',
  legendPointLoad: '集中荷載 Point P',
  secPresets: '香港工程預設 HK Presets',
  secSupportGeom: '截面、支座與跨度 Section, Supports & Spans',
  secMaterialRebar: '材料與鋼筋 Materials & HKCP-2020 Bars',
  secAsProv: '實配面積校核 Provided Steel (As,prov)',
  secLoads: '荷載與多工況包絡 Loads & Envelope',
  supSimply: '單跨 Single',
  supCantilever: '懸臂 Cantilever',
  supContinuous: '連續 Continuous',
  spanCountLabel: '連續跨數 Spans (2–5)',
  spanSuffix: '跨',
  totalLengthBadge: '總跨長 Total L',
  lblSpanEach: '每跨跨度 Equal Span L',
  lblSpanSingle: '有效跨度 Span L',
  lblWidth: '肋寬 Web Width bw',
  lblDepth: '梁總深 Overall Depth h',
  lblCover: '保護層 Cover',
  lblConcreteGrade: '混凝土等級 Concrete fcu',
  lblMainSteelGrade: '主筋級別 Main fy',
  lblLinkSteelGrade: '箍筋級別 Link fyv',
  lblMainBarDia: '受拉主筋 Tension φ (CS2)',
  lblCompBarDia: '受壓／頂筋 Comp. φ′',
  lblLinkDia: '抗剪箍筋 Link φv',
  modeAuto: '自動優化 Auto',
  modeManual: '自訂支數 Manual',
  lblMainBarCount: '受拉主筋支數 Tension Bars',
  lblCompBarCount: '受壓／頂筋支數 Comp. Bars',
  lblAsReq: '需配 As,req',
  lblAsProv: '實配 As,prov',
  lblAsMin: '最小 As,min',
  lblAsPrime: '受壓 As′,prov',
  lblPass: '足夠 PASS',
  lblInsufficient: '不足 FAIL',
  chkSelfWeight: '自重 Self-Wt (24.5 kN/m³)',
  subUdl: '均布荷載 UDL (CoP DIL 2011)',
  lblUdlGk: '附加恆載 UDL Gk',
  lblUdlQk: '外加活載 UDL Qk',
  subTdl: '三角形荷載 TDL (Two-way Slab / Earth)',
  lblTdlShape: '分佈形狀 TDL Profile',
  tdlSymmetric: '對稱三角 Symmetric (0→Peak→0)',
  tdlAscending: '遞增三角 Ascending (0→Peak)',
  tdlDescending: '遞減三角 Descending (Peak→0)',
  lblTdlGkPeak: '峰值恆載 TDL Gk,peak',
  lblTdlQkPeak: '峰值活載 TDL Qk,peak',
  subPointLoad: '可調位置集中荷載 Movable Point Load',
  lblPointGk: '集中恆載 Pk,G',
  lblPointQk: '集中活載 Pk,Q',
  lblPointPos: '作用位置 Pos x_P',
  subAxialRedist: '軸力與重分佈 Axial & Redistribution',
  lblAxial: '服務軸力 Service Nk (+壓/-拉)',
  lblRedist: '支座彎矩重分佈 Redist. (Cl. 5.2.9)',
  hoverPrompt: '滑鼠移至下方內力圖聯動 3D 切面 · Hover diagram to sync 3D cutting plane',
  hoverSectionPos: '剖面 Section',
  bmdTitle: '彎矩圖 BMD Envelope (kNm · 受拉側向下)',
  sfdTitle: '剪力圖 SFD Envelope (kN · d 臨界區)',
  afdTitle: '軸力圖 AFD (kN · +壓 / -拉)',
  copHeaderTitle: '屋宇署 CoP 公式溯源 · BD CoP Provenance',
  copHeaderSubtitle: 'HKCP-2020 (CoP Concrete 2013 + 2022–2024 Amend.)',
  copFormulaTitle: '規範標準公式 · Code Standard Formula',
  copSubstTitle: '當前數值代入 · Live Substitution',
  copSourcePrefix: '出處 Source：',
  copAmendmentPrefix: '修訂 Amendments：',
  copLocationPrefix: '位置 Location：',
  copPageFormat: (p: number) => ` (CoP p.${p})`,
  copGuardPrefix: '適用條件 Note：',
  clTitle: '版本歷史與更新總結 · Release Changelog',
  clSubtitlePrefix: '單一事實來源 Single Source of Truth',
  clBuildHash: 'Build SHA',
  clCloseLabel: '關閉 Close',
  clCopImpact: 'CoP 計算變動 Calc Impact',
  clCopBaseline: '規範基準 Code Baseline：',
  clAdded: '新增功能 Added',
  clChanged: '優化與更新 Optimized & Changed',
  clFixed: '錯誤修正 Fixed',
  clRemoved: '移除項目 Removed',
  presets: {
    residential: {
      label: '住宅矩形單跨梁 · Residential Rect. (C35 · UDL+TDL)',
      desc: '6.00m Pinned–Roller 矩形次梁，含雙向板對稱 TDL 與 24.5 kN/m³ 自重',
    },
    officeContinuous: {
      label: '商廈不等跨連續 T 梁 · Office 3-Span Unequal T-Beam (C45)',
      desc: '6.5+8.5+6.5m 不等跨 T-Beam，含 HKCP 4 工況棋盤活載包絡 (LC1–LC4)',
    },
    cantileverBalcony: {
      label: '外挑懸臂 L 形邊梁 · Cantilever L-Beam (C40 · Fixed–Free)',
      desc: '2.80m Fixed–Free 懸臂 L 梁，測試負彎頂翼緣受拉與 Table 9.1(ii)',
    },
    transferC80: {
      label: '高強固端重載梁 · C80 Fixed–Fixed Heavy Beam (K′=0.094)',
      desc: '7.00m Fixed–Fixed 固端梁，觸發 K > K′ 雙筋設計與 αz = 0.36',
    },
    transferBeam: {
      label: '香港平台深轉換梁 · HK Podium Transfer Beam (6.0m · 1000×2600 · C50)',
      desc: '承托上層轉換柱 6,080 kN (ULS)，觸發 Cl. 6.9 (2024修訂) 壓拉桿 STM、Cl. 6.1.2.5(g) 短剪跨增強與 0.25% 防裂腰筋',
    },
  },
};

export const UI_STRINGS: Record<Language, UiStrings> = {
  'zh-HK': BILINGUAL_STRINGS,
  en: BILINGUAL_STRINGS,
};
