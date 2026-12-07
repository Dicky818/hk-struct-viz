# HKStructViz — 香港屋宇署 CoP 互動式 3D 結構分析與設計平台

<!-- AUTO-VERSION-START -->
![Version](https://img.shields.io/badge/version-v0.1.1-2563EB?style=flat-square) ![Updated](https://img.shields.io/badge/updated-2026--12--07-0F766E?style=flat-square)
<!-- AUTO-VERSION-END -->

> **Live Demo (GitHub Pages)**：https://dicky818.github.io/hk-struct-viz/  
> **架構特色**：100% 純前端靜態 SPA（零 Supabase／零獨立後端），所有結構計算、3D 模型渲染、內力圖及屋宇署 CoP 公式溯源均於瀏覽器即時執行。

---

## 核心功能

- **即時滑桿與 3D 結構視口（Three.js / React Three Fiber）**：支援 `3D 鋼筋籠`（GPU `InstancedMesh` 箍筋間距聯動）、`放大變形`、`應力雲圖` 及 `中性軸平面` 切換。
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
| **Beam（梁）** | 已上線 (`v0.1.0`) | Cl. 6.1.2 (Eq. 6.1–6.19, Table 6.1–6.3), Cl. 7.3.4 (Table 7.3–7.5), Table 9.1 |
| **Column（柱）** | 規劃中 (`v0.2.0`) | Cl. 6.2.1 (Eq. 6.46–6.58c, Table 6.11–6.14), Cl. 9.5 & 9.9.2 |
| **Slab（樓板）** | 規劃中 (`v0.3.0`) | Cl. 6.1.3 (Eq. 6.26–6.29, Table 6.4–6.8), Cl. 6.1.5 |
| **Wall（結構牆／剪力牆）** | 規劃中 (`v0.6.0`) | Cl. 6.2.2 (Eq. 6.59, Table 6.15), Cl. 5.4, Cl. 9.6 |
| **Staircase（樓梯）** | 規劃中 (`v0.7.0`) | Cl. 6.6 (Eq. 6.70, Cl. 6.6.2.1), CoP DIL 2011 Table 3.2 |

## 最新版本更新總結（Recent Changelog）

<!-- AUTO-CHANGELOG-START -->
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
