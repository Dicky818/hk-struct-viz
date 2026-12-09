# HKStructViz 修復候選：已改甚麼、哪些結果仍不可採用

四張產品修正票已提交 GitHub；**未合併、未加 tag、未部署。** 本報告的測試對象是 [`v0.16.5` 候選 `e86a471`](https://github.com/Dicky818/hk-struct-viz/commit/e86a471bf02aac02c93dd025cba1b032c9ceb7e1)。線上仍是 `v0.16.0`。下列結果只屬合成資料的技術驗證，D3 工程簽核仍是 **0/3**。

## 逐票審閱，不直接合併到 main

| Draft PR | 使用者可見的改變 | 不在本票放行的部分 |
|---|---|---|
| [#3 · 無效幾何](https://github.com/Dicky818/hk-struct-viz/pull/3) | 梁高／板厚缺漏、為零、負值或非數字時停止分析，移除舊結果、圖及設計判定；畫面和原生 A4 明示 `BLOCKED`。提供修正尺寸及恢復示例入口。 | 不把其他材料錯誤或每種不合理但為正的尺寸一概當作已處理。 |
| [#4 · 樓板抗剪](https://github.com/Dicky818/hk-struct-viz/pull/4) | Table 6.3 的材料強度修正上限改為 80 MPa；沒有剪力筋時，深度因子下限為 0.67。深平板首圈混凝土抗剪強度由 0.561907 降至 0.480995 MPa，低於需求 0.542401 MPa。深 C40 肋的強度由 0.740735 降至 0.681736 MPa，同樣低於需求 0.711709 MPa。 | 四條路徑繼續停用作工程設計。受影響的雙向板、平板及密肋板採板型封鎖；報表只印限制及輸入，不給可採用的配筋或局部通過。普通單向實心板和轉換板不受此板型封鎖。 |
| [#5 · 梁截面](https://github.com/Dicky818/hk-struct-viz/pull/5) | 三個內力圖、3D 切面、讀數及 A4 共用已求解站。由任一 SVG 或真實 canvas 選站時，M/V/N 分別有單位。6 m 梁由 1.50 m 點至 4.50 m，實測剪力由 +15 變 −15 kN；拖動旋轉不會改站。 | 真實集中荷載或支座跳點左右側，仍欠完整瀏覽器算例；既有 solver 沒有供應的單側值不另行插算。 |
| [#6 · 基腳及開孔](https://github.com/Dicky818/hk-struct-viz/pull/6) | 基腳四類容量判定不再加 `1e-6` 餘量；保留幾何近零容差。轉換板沒有證據符合單一鄰柱小孔條件時不豁免，多孔不假設已有聯集模型。拆開基腳及轉換板涉及的來源與適用限制。 | 基腳外周 `v = vc` 的條文適用仍待具名定案；本候選保留既有等號分支，不據此證明合規。C60／C80 舊梁抗剪基準仍欠實配及錨固證據。 |

四票依附順序為 **#1 → #3 → #4 → #5 → #6**。這個次序讓各票只顯示自己的差異，版號不代表四次正式發布。請獨立審閱，將來才決定併版方式。最終合併後如有新 SHA，須重跑。基腳匯入的 [#1](https://github.com/Dicky818/hk-struct-viz/pull/1) 沒有被改寫；本輪另跑其 43/43 專項測試。Geoguides 1–7 的 [#2](https://github.com/Dicky818/hk-struct-viz/pull/2) 是獨立文件票，仍待覆核。

## 同一候選上的實測

- **單元及工程重播。** 60 個測試檔的 Vitest **938/938** 通過，沒有略過。型別檢查、正式打包通過。D3 三票的九份封存輸入及不變的預期值共 **615/615** 符合；另測 PF1 省略承壓欄，匯入為 `null`，承壓為 `BLOCKED`。D4 原有 20/20 及新增 13/13 通過；六個指定突變 **6/6** 因指定斷言失敗，還原後各自恢復全綠。這是技術重播，不是獨立工程師簽署。
- **首載。** 舊預算腳本只認固定 manifest 鍵；整合版本輸出具雜湊名的 Beam chunk，導致腳本在量度前退出。現由 HTML 入口定位唯一動態 Beam workspace，沿其全部靜態依賴計算。實測 **670,091 bytes raw／213,465 bytes gzip**，低於 800,000／260,000。缺少 workspace、重複、提前載入 3D 或容量超額四個反例均被拒絕。此處量度容量，不是實機載入秒數。
- **原生列印與還原。** 修正前同一輸入的梁、板 PDF 皆出 `FAIL`；候選兩份均顯示 `BLOCKED`。資料重新有效後恢復真實設計結果，不一律顯示通過。另驗缺欄、null、負值、錯誤類型、匯出再匯入及新頁開啟分享。針對性重播 21/21 通過；第一次失敗觀測亦封存，見下方記錄。
- **樓板及基腳現場操作。** 真實 Chromium 匯入兩個樓板反例，畫面與原生 PDF 均有 `D2-SLAB-01` 使用限制。普通單向控制例沒有誤封。多孔案例經分享用新頁重開後，原生 PDF 仍保留多孔限制。九項重播 9/9 通過。基腳上限反例按 PDF 中指定的 X 向柱面抗彎行核對，未用其他項目的全局 `FAIL` 代替。
- **截面互動。** 真實 Chromium 的獨立選站測試 **18/18** 通過，包括三張圖選站、3D 反向點選、帶符號的同工況 M/V/N、拖曳、儲存重開、A4 及幾何改動。這些是新的操作證據，沒有改寫舊 D5 成績。

## 為何 D5 和 D6 仍未放行

舊版 D5 矩陣只把 D1 的固定版號字串改為候選版號。原 44 項 **44/44**；另 117 行中 **112 通過、4 失敗、1 待實機**。自動行全部執行，執行例外為零。Chromium 與 Linux WebKit 的兩款手機尺寸合計 84/84。修正前的同環境對照有一次 360 px WebKit 樓板跳轉失敗；最終通過不能證明它不會間歇重現。

四個紅項為 `D5-STATION-3D`、`VALUES`、`UNITS`、`REVERSE`。前三項仍比對舊 JSX 或舊包絡讀數字串，最後一項把結果固定寫為 `False`。原始 runner 及分母均未更改；新測試直接量三維切面、真點選前後的站號、各工況數值及單位。下一步是在遷移分支審閱新的斷言及兩個停用 picking／dispatch 的反例，然後在同一 SHA 重新正式跑矩陣，不能靠刪除紅項放行。

請工程負責人先委任非唯一改碼作者為獨立覆核者，逐票簽署 TB、TP、PF。樓板特別要核對鋼筋方向、有效深度、延伸及錨固、托板外緣配筋假設和沖切等號。QA 仍欠真實 iPhone Safari 的操作及列印記錄。**不切換 D6，不解除樓板使用限制，不以候選發布結束舊案。** 真實舊案重播為 0，候選個案母數尚未建立；舊基腳檔有 250 kPa，須按最初 JSON 和工地地勘逐案追溯。

## 查閱與重跑證據

測試針對完整產品 SHA `e86a471bf02aac02c93dd025cba1b032c9ceb7e1`；另有上述候選的文件證據提交，不會改變 `src/`、版本或部署。對照基線為 `cc21fbbe7b3aec2baf1988dd3b724b864e8d033f`。技術票的原始工況及評估來自遷移證據 SHA `2ce6a522241947d141c7664c40ef3e959125112f`。所有工程資料均為合成測例。

- [最終 D3 逐項結果](fixed/d3-final/result.json)；[D4 指定錯因、返回碼及還原](fixed/d4-final/result.json)；[Vitest 原始統計](fixed/final-vitest.json)；[首載依賴清單](fixed/final-budget.json)。
- [凍結 D5 的最終矩陣與分母](fixed/d5-final/execution.json)；[原行明細](fixed/d5-final/additional-results.json)；[修正前的矩陣](controls/d5-before/execution.json)；[最終選站互動](fixed/selection-final/results.json)。
- [梁／板輸入與 A4 重播](fixed/geometry-binding-replay/results.json)；[樓板限制／基腳／開孔重播](fixed/scope-binding-replay/result.json)。第一次的額外測試一行在樓板封鎖卡完成掛載前取樣，另一行用錯基腳英文標題配對。首輪的[幾何](fixed/geometry-final/results.json)及[基腳／樓板](fixed/scope-final/result.json)記錄保留；重播改為等候實際 alert 和比對指定 X 向 PDF 行，沒有改產品。
- 原問題、官方守則定位、單票 red／green 及反例見各票報告：[W3](../remediation-w3/REPORT.md)、[W2](../remediation-w2/REPORT.md)、[W4](../remediation-w4/REPORT.md)、[W5](../remediation-w5/REPORT.md)。七個專案 Skills 的職責沿用[執行書](https://github.com/Dicky818/hk-struct-viz/blob/c3ccb988e11c106e970cdba69abb6f70789e48fc/docs/plans/remediation-execution-plan.md)；未切換核心或刪除相容入口。
