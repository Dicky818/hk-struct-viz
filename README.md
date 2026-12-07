# HKStructViz — 香港屋宇署 CoP 互動式 3D 結構分析與設計平台

<!-- AUTO-VERSION-START -->
![Version](https://img.shields.io/badge/version-v0.3.1-2563EB?style=flat-square) ![Updated](https://img.shields.io/badge/updated-2026--12--08-0F766E?style=flat-square)
<!-- AUTO-VERSION-END -->

> **Live Demo (GitHub Pages)**：https://dicky818.github.io/hk-struct-viz/  
> **架構特色**：100% 純前端靜態 SPA（零 Supabase／零獨立後端），所有結構計算、3D 模型渲染、內力圖及屋宇署 CoP 公式溯源均於瀏覽器即時執行。

---

## 核心功能

- **滑桿＋直接數字輸入（保留小數後兩位）與繁體中文／英文雙語介面**：所有幾何、荷載與配筋參數皆支援即時滑動與精確數值輸入，並提供一鍵 `繁體中文 / EN` 切換。
- **多元支承與完整荷載求解（直接剛度法 DSM）**：支援簡支梁、懸臂梁及 **2 至 5 跨連續梁**，同步求解 **UDL（均布荷載）**、**TDL（對稱／遞增／遞減三角形分佈荷載）**、**任意位置集中荷載（Point Load）** 及軸向力。
- **HKCP-2020 完整鋼筋規格與 $A_{s,\text{prov}}$ 實配校核**：提供 CS2:2012 全系列 **10 種標準鋼筋直徑（6–50 mm）**、主筋與**剪力箍筋獨立鋼材級別（Grade 250 / 500B / 500C）**，以及自動／手動實配面積 $A_{s,\text{prov}}$ 聯動校核（影響 $M_u$、抗剪 $v_c$ 與撓度 $f_s$）。
- **柱（Column）HKCP-2020 軸壓與雙向彎矩互動圖（`v0.3.0`）**：同時支援**矩形／正方形柱**（$n_x \times n_y$ 配筋＋四角加大筋）與**圓形柱**（Eq. 6.58a–c 圓柱抗剪＋螺旋／圓形箍筋），提供 **2D $N\text{–}M$ 互動曲線**、**定軸力 $N$ 之 $M_x\text{–}M_y$ 雙向切面（嚴謹應變協調法 vs Table 6.14 簡化法同框對照）**、**3D $N\text{–}M_x\text{–}M_y$ 破壞曲面**、**多荷載工況包絡（Multi-Load-Case Envelope）**、長細柱 $P\text{–}\Delta$（$M_{\text{add}}$ 與 $K$ 迭代）及 Cl. 9.9.2 / 2024 年 4 月修訂延性臨界區檢核。
- **即時 3D 結構視口（Three.js / React Three Fiber）**：支援 `3D 鋼筋籠`（GPU `InstancedMesh` 箍筋間距聯動）、`放大變形`、`應力雲圖`、`中性軸平面` 及 UDL／TDL／可移動集中荷載 3D 箭頭群。
- **同步內力圖表（BMD / SFD / AFD）**：滑鼠懸停於彎矩圖、剪力圖或軸力圖任一點時，3D 視口同步移動青色剖面游標並顯示局部 $M(x), V(x), N(x), \delta(x)$。
- **香港屋宇署 CoP 公式溯源抽屜**：逐行以 KaTeX 呈現標準公式與當前滑桿代入數值，精確標註所屬《作業守則》版本、條文編號、公式編號、附表及官方 PDF 頁碼：
  - *Code of Practice for Structural Use of Concrete 2013 (2020 Edition)*（含 2022 年 2 月、2023 年 6 月及 2024 年 4 月修訂）
  - *Code of Practice for Dead and Imposed Loads 2011 (2021 Edition)*
  - *Code of Practice on Wind Effects in Hong Kong 2019*（含 2023 年 12 月修訂，後續構件整合）
- **內建版本號與歷代更新總結**：網頁頂部固定顯示當前版本徽章，點擊可查閱每次發布的新增、優化、修正與移除項目。
- **無資料庫本地存取與計算書匯出**：支援 LocalStorage 自動暫存、`.hkstruct.json` 匯出／匯入、URL Hash 參數分享連結及 A4 屋宇署計算紙列印排版。

## 構件模組開發進度

| 構件模組 | 狀態 | 對應屋宇署 CoP 核心條文 |
| :--- | :--- | :--- |
| **Beam（梁）** | 已上線 (`v0.1.0` / `v0.2.0`) | Cl. 6.1.2 (Eq. 6.1–6.19, Table 6.1–6.3), Cl. 7.3.4 (Table 7.3–7.5), Table 9.1 |
| **Column（柱）** | 已上線 (`v0.3.0`) | Cl. 6.2.1 (Eq. 6.46–6.58c, Table 6.11–6.14), Cl. 9.5 & 9.9.2 (incl. Apr 2024 Amend.) |
| **Slab（樓板）** | 規劃中 (`v0.4.0`) | Cl. 6.1.3 (Eq. 6.26–6.29, Table 6.4–6.8), Cl. 6.1.5 |
| **Wall（結構牆／剪力牆）** | 規劃中 (`v0.6.0`) | Cl. 6.2.2 (Eq. 6.59, Table 6.15), Cl. 5.4, Cl. 9.6 |
| **Staircase（樓梯）** | 規劃中 (`v0.7.0`) | Cl. 6.6 (Eq. 6.70, Cl. 6.6.2.1), CoP DIL 2011 Table 3.2 |

## 最新版本更新總結（Recent Changelog）

<!-- AUTO-CHANGELOG-START -->
### v0.3.1 (2026-12-08) `CoP 計算變動`
> 針對 C80 高強混凝土圓形螺旋柱實測驗證發現之邊界條件進行修正：補齊 Cl. 6.1.2.5(k) Eq. 6.22 軸向拉力（N < 0）抗剪折減與 Eq. 6.23 防剪裂參考值，並新增 C80 圓形螺旋柱回歸基準測試。

- **新增 (Added)**：於 columnSolver.test.ts 新增 Benchmark 13：C80 Ø800 圓形螺旋柱專屬基準測試，覆蓋 Fig. 6.1 高強本構（εcu = 0.00323、s = 0.72x）、3D 極限破壞曲面軸對稱精度、Eq. 6.58a–c 圓柱螺旋抗剪及拉力抗剪折減驗算（總測試組數擴充至 28 組）。；於屋宇署 CoP 公式溯源抽屜（col.shear）補充顯示 HKCP-2020 Cl. 6.1.2.5(k) Eq. 6.23 防剪裂參考抗剪強度 vc'，方便高軸壓柱工程師比對參考。
- **錯誤修正 (Fixed)**：修正柱抗剪檢核（圓形柱與矩形柱）在軸向受拉工況（N < 0）時未依 HKCP-2020 Cl. 6.1.2.5(k) Eq. 6.22（p. 51）代入負值 N 折減混凝土抗剪強度 vc' 之偏不保守邊界問題，現已精確折減並設下限 0 MPa。

### v0.3.0 (2026-12-08) `CoP 計算變動`
> 正式推出第二構件「Column 柱」完整互動設計模組：涵蓋矩形／正方形柱（支援 nx×ny 配筋與四角加大筋）及圓形柱（含 Eq. 6.58a–c 圓柱抗剪及螺旋／圓形箍筋）、HKCP-2020 雙軌軸壓－雙向彎矩互動圖（2D N–M、定 N 雙向切面、3D 破壞曲面）、多荷載工況包絡（Multi-Load-Case Envelope）及 2024 年 4 月延性構造檢核。

- **新增 (Added)**：新增 Column（柱）互動設計模組並啟用頂部「Beam 梁 / Column 柱」雙構件切換，同步支援矩形／正方形對稱配筋柱與圓形柱（Circular Column）。；新增雙軌 HKCP-2020 軸壓－雙向彎矩計算引擎：同時運行「精確多邊形半平面裁切 3D 應變協調求解器（C30–C100，含 Fig. 6.1 高強混凝土 εcu 與 s=0.90/0.80/0.72x）」及「屋宇署 Table 6.14 / Eq. 6.57–6.58 簡化雙向彎矩法」，同框對比兩種方法之承載力使用率（DCR）。；新增四合一互動圖分析中心：2D N–M 互動曲線（可切 N–Mx / N–My / 斜向剖面 N–Mθ，附 Eq. 6.55 & 6.56 軸力上限及懸停讀數）、定軸力 N 之 Mx–My 雙向切面（實線嚴謹包絡 vs 虛線 Table 6.14 包絡）、Three.js 可旋轉 3D N–Mx–My 極限破壞曲面，以及沿柱高 AFD / BMD（含一階 vs P–Δ 總彎矩）/ SFD 內力圖。；新增多荷載工況包絡（Multi-Load-Case Envelope）管理器：支援新增、刪除、啟用／停用與逐一編輯多個軸力－雙向端彎矩－剪力工況點，於 2D/3D 互動圖上同框顯示並自動標註主控工況（Governing Case ★）。；新增完整長細柱二階效應（Cl. 6.2.1.1–6.2.1.3，Table 6.11/6.12 有／無側向支撐有效長度、最小偏心距 emin、Eq. 6.48–6.53 附加彎矩 Madd 及可選 Eq. 6.49 軸力折減係數 K）。；新增矩形柱 nx×ny 周界配筋與四角加大筋（含 Cl. 9.9.2.1(a) 最小鋼筋 ≥ 2/3 最大鋼筋檢核），以及圓形柱 ≥6 支圓周配筋、螺旋／圓形箍筋與 HKCP-2020 Cl. 6.2.1.4(e)(iii) Eq. 6.58a–6.58c 圓柱抗剪（並嚴格套用 Eq. 6.22 Note 2 Vh/M ≤ 1.0 上限）。；新增 3D 柱體視口（含臨界區 lcr 加密箍筋／3D 連續螺旋箍筋、放大變形模式、應力雲圖）與右下角即時 2D 截面圖（動態顯示斜向中性軸、混凝土受壓應力塊及逐支鋼筋拉壓狀態）。；新增香港柱延性與 2024 年 4 月修訂構造檢核（Cl. 9.5 & Cl. 9.9.2：0.8% 最低含鋼率、4.0% 延性上限、軸壓比 N/(Ag·fcu) 分段臨界區 lcr 與 0.60 警戒、Fig. 9.5(g)–(i) 135° 彎鉤約束）及 A4 列印計算書多工況總表。
- **優化與更新 (Changed)**：抽取共用香港規範材料庫（src/engine/hkcpMaterials.ts）與雙向兩位小數數值控制元件（src/components/NumericParamField.tsx），統一 Beam 與 Column 兩大構件的規範來源與操作體驗。；將 CopDrawer 泛化支援任意構件之 TraceableResultLike，並擴充 Vitest 基準驗算測試至 27 組（既有 Beam 15 組＋新增 Column 12 組解析與基準驗證，誤差均 < 0.5%）。

### v0.2.0 (2026-12-07) `CoP 計算變動`
> 重大工程互動升級：新增雙向數字輸入（兩位小數）、繁體中文／英文介面切換、HKCP-2020 完整 10 種鋼筋直徑與剪力箍筋級別選擇、As,prov 實配鋼筋面積校核、UDL＋TDL＋可調位置集中荷載，以及 2 至 5 跨連續梁直接剛度法（DSM）求解器。

- **新增 (Added)**：新增繁體中文／英文（zh-HK / EN）即時介面切換器，涵蓋參數側欄、KPI 狀態列、3D 圖例、內力圖表、屋宇署 CoP 溯源抽屜、更新日誌與列印計算書。；所有數值參數全面升級為「滑桿＋直接數字輸入框（保留小數後兩位）」，支援精確輸入任意工程數值並自動驗證上下限。；新增 HKCP-2020 / CS2:2012 全部 10 種標準鋼筋直徑（6, 8, 10, 12, 16, 20, 25, 32, 40, 50 mm，附單支截面積 mm²），覆蓋受拉主筋、受壓／架立筋與抗剪箍筋。；新增獨立之抗剪箍筋鋼材級別選擇器（Grade 500B / 500C / 250，Table 3.3），自動聯動 R／T 標記、Asv/sv 及箍筋間距計算。；新增實配鋼筋面積（As,prov）控制與即時校核面板：支援「自動優化配筋」與「自訂主筋／壓筋支數」，即時比較 As,req、As,min 與 As,prov（含 PASS/FAIL 警示，並即時聯動 Table 6.3 抗剪 vc 及 Table 7.4 使用應力 fs 修正係數）。；新增三角形分佈荷載 TDL（支援對稱三角形 0→峰→0、左遞增 0→峰、左遞減 峰→0 三種形狀），並於 3D 視口以紫色三角形箭頭群即時呈現。；新增集中荷載（Point Load）位置控制參數 x_P（0.00 m 至全梁總長），可自由滑動或輸入精確座標，3D 荷載箭頭與內力圖同步移動。；連續梁升級支援 2 跨至 5 跨自由選擇（2 / 3 / 4 / 5 Spans），採用一維直接剛度法（Direct Stiffness Method）精確求解多跨彎矩、剪力、支座反力與 SLS 彈性撓度。
- **優化與更新 (Changed)**：3D 視口與 SVG 內力圖升級支援多跨支座標記、集中荷載定位線與 2 位小數即時數值顯示。；擴充 Vitest 基準驗算測試至 16 組，新增 2–5 跨連續梁 DSM 靜力平衡、3 跨解析閉合解（-0.10 wL²）、對稱 TDL 解析解（wL²/12）、偏心集中荷載（Pab/L）、Grade 250 箍筋與 As,prov 覆寫測試。
- **錯誤修正 (Fixed)**：修正先前版本無法獨立選擇抗剪箍筋鋼材級別（fyv）之介面缺口。
- **移除／剷除 (Removed)**：移除舊版固定「兩跨連續梁（two-span-continuous）」硬編碼分支，統一由支援 2–5 跨之直接剛度法連續梁引擎取代（保留舊版 LocalStorage / URL 分享連結自動向下兼容遷移）。

### v0.1.1 (2026-12-07)
> 啟用 GitHub Pages 自動初始化管線並清理建置暫存追蹤檔。

- **新增 (Added)**：在 GitHub Actions 工作流加入 actions/configure-pages@v5（enablement: true），支援自動啟用與配置 GitHub Pages 靜態託管。
- **優化與更新 (Changed)**：於 .gitignore 新增 *.tsbuildinfo 規則，保持 Git 歷史紀錄整潔。
- **錯誤修正 (Fixed)**：修正首次推送至全新倉庫時因 GitHub Pages 尚未啟用而導致 actions/deploy-pages@v4 回傳 404 的部署問題。
- **移除／剷除 (Removed)**：從版本追蹤中移除本機 TypeScript 增量建置暫存檔 tsconfig.tsbuildinfo。

### v0.1.0 (2026-12-07) `CoP 計算變動`
> HKStructViz 初始版本上線：推出 Beam（梁）完整 3D 互動原型、BMD/SFD/AFD 聯動圖表、屋宇署 CoP 公式溯源抽屜及純前端 GitHub Pages 部署管線。

- **新增 (Added)**：新增 Beam（梁）互動設計模組，支援簡支梁（Simply Supported）、懸臂梁（Cantilever）及兩跨連續梁（Two-Span Continuous），即時調整幾何、材料（C30–C100）、保護層、荷載與彎矩重分佈。；新增 Three.js / React Three Fiber 互動式 3D 視口，支援鋼筋籠實體透視（InstancedMesh 箍筋間距聯動）、放大變形模式、應力利用率雲圖及中性軸平面顯示。；新增同步懸停聯動的 SVG 彎矩圖（BMD，受拉側向下＋抗彎承載力包絡）、剪力圖（SFD，d 距離臨界截面＋vc/vr/vmax 門檻色帶）與軸力圖（AFD）。；新增屋宇署 CoP 公式溯源抽屜，逐行以 KaTeX 呈現標準公式與即時代入數值，並標註精確條文、公式編號、附表及官方 PDF 頁碼。；新增頂部版本號徽章與歷代更新總結視窗（Changelog Modal），清楚分類展示每次發布的新增、優化、修正與移除項目。；新增純前端 LocalStorage 自動暫存、.hkstruct.json 專案檔匯出／匯入、URL 參數分享連結及 A4 屋宇署計算紙列印樣式（零 Supabase／零後端）。
- **優化與更新 (Changed)**：建立單一事實來源版本同步機制（scripts/sync_release.mjs）與 GitHub Actions CI/CD 管線，每次更新自動校核基準測試並同步更新 README.md 與 GitHub Pages。
<!-- AUTO-CHANGELOG-END -->

## 本地開發與驗證指令

```bash
npm install
npm run dev           # 啟動本地開發伺服器
npm run test          # 執行 HK CoP 2013 基準驗算測試（誤差容差 < 0.5%）
npm run sync:release  # 校核版本一致性並自動同步 README.md
npm run build         # TypeScript 檢查與生產靜態打包
```

## 專業免責聲明

本平台僅供結構工程設計輔助、初步構件估算與規範教學用途。根據香港《建築物條例》（第 123 章），所有法定結構圖則與計算書之專業責任概由註冊結構工程師（RSE）承擔。
