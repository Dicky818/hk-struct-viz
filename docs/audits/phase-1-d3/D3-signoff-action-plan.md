# D3 工程簽核：為何仍是 0/3，以及三張票怎樣交審

截至 2026 年 12 月 9 日，**D3 卡在三張手算票均未有具名工程決定**。轉換梁、轉換板及基腳三票的「工程負責人／獨立工程覆核者／QA 或發布負責人」欄仍全部寫着「未指定／未提供／未簽」。現有資料已足夠派票；最有效的下一步是指定人選、鎖定同一產品版本，然後逐票重算，而不是再跑一輪相同的自動測試。[1] [2] [3] [4]

## 615/615 為何沒有換來一張簽核？

**測試比對的是已封存的答案；工程師要判斷的是答案及適用條件是否正確。** 九份輸入分屬三票：轉換梁 188 項、轉換板 198 項、基腳 229 項。615 項包括匯入欄位、數值和狀態，不是 615 條規範都經過獨立覆核。原始跑次即使 615 項全對，仍在另外一項「漏填地基承壓值」診斷揭發假 `PASS`。在候選 `9c3397f`，同一個漏欄個案已正確 `BLOCKED`，原 615 項仍全對。[5] [6]

**報表也不是簽核台帳。** 重播程式直接寫入 `namedSignoffs: '0/3'`，沒有讀取人員或批准記錄。這個欄位只表示該次自動執行不提供人工簽核；目前確實未簽，是從三張原票得知。日後取得簽核，應另存有日期、可追查至本人及底稿的決定，不改歷史 JSON。進度以「已正式接受的票／三張票」計，不把一張票上三個角色的姓名當作三張票。[2] [3] [4] [7]

**簽核必須註明版本。** 原始票和封存輸入在遷移提交 `2ce6a52`；較早的九份輸入、畫面及原生 A4 共 27/27，是另一個固定產品 `fb20e04` 的證據。建議今輪選 `9c3397f` 作簽核對象，因它已有三票最新重播。若要簽的是線上 v0.16.5 `feaca59`，便另立該版的套件；不可把舊 A4、候選求解結果和線上版本拼成一次驗收。[5] [6] [8] [9]

## 三張票各要工程師決定甚麼？

**先派 D3-TB｜轉換梁：這張票要驗到一個正確的 `FAIL`。** 以 D3 的 900 × 900 mm 柱底算例為準。交換 LC-A、LC-B 的順序後，兩次都應由 LC-B 的 20,200 kN 控制。柱底承壓是 24.94 MPa，高於本例有墊層接觸的 20.00 MPa 上限。覆核者應從兩接觸面均為 C50、`m=1` 的假設重算，使用 2024 年 4 月修訂 Cl.6.9.3.3、Eq.6.79（修訂 PDF 第 9 頁），不能套用 C-C-C 節點的 22.5 MPa。只停用 LC-B 後，LC-A 是 7.51 MPa：局部通過，整體仍為 `NOT_ASSESSED`。**可簽範圍**是這個接觸面與同工況選取；不是整條轉換梁、完整壓拉桿模型或實配錨固。若交換次序會改變控制工況，或停用後出現整體 `PASS`，退回此票。[2] [10]

**同步派 D3-TP｜轉換板：要重畫孔洞投影，而非抄一個周長。** 按 Cl.6.1.5.7(g) 從受載區**邊緣**量到開孔的距離，再從受載區**形心**畫射線。TP08 的未扣減周長為 29,724 mm；孔洞使其中 1,651.333 mm 無效，剩餘 28,072.667 mm。覆核底稿應附標有起點、深度及交點的圖。關孔後，扣減變零、原周長不變。另一個 TP04 重疊對照要維持 `NOT_ASSESSED`，不可把 Fig.6.15 的自由邊規則當作重疊算法。**可簽範圍**是指定單一矩形大孔及重疊攔截；現版在無可靠鄰柱證據時不採用小孔豁免，這張票不認證多孔、一般自由邊或完整沖切設計。[3] [11] [12]

**D3-PF｜基腳：把可核實的測試行為，與尚待裁決的工程界線拆開。** PF1 的 250 kPa 是算例假設，不是場地勘察結論。先驗服務狀態的**總**基底壓力 176.925 kPa，再驗極限狀態用於結構計算的**淨**反力 229.167 kPa。兩者不能互換。分別測明確 `null` 及完全漏欄均須封鎖；還原原值應重現原結果。覆核者另須交代剛性全接觸及有效鋼筋的假設。[4] [6]

基腳還有一個值得保留的實質問題：候選已移除用來放寬容量判定的 `1e−6`，但外周沖切恰好 `v = vc` 時，軟件沿用通過分支。Cl.6.1.5.7(f) 和同節(d)／基腳 Cl.6.7.2.4(b) 的措辭並不相同。**請工程負責人及覆核者書面裁決等號的適用條件**。若原 PF1 遠離界線，可只接受該固定算例，明列等號與真實場地承壓不在批准範圍；若此票聲稱驗證包括等號或實際場地的承壓判定，應維持待補，不用一份合成算例代簽。[4] [11] [12]

## 建議用三個工作天推進，不以日期自動放行

1. **第 1 個工作天：工程負責人派票，QA 封包。** 指定熟悉相應構件、不是該計算唯一作者的獨立覆核者，確認其接辦及交回日期。每票列產品完整 SHA、三份輸入各自的 SHA-256、規範版本與印刷／PDF 頁碼，另附可填寫的空白底稿。若有人尚未接辦，標「待指派」，不要標「覆核中」。
2. **第 2 個工作天：覆核者先重算，再揭示產品輸出。** 獨立列假設、公式、代入、未取整結果、單位、控制工況及預期局部／整體狀態；先寫明容差，再與封存答案比對。建議先交 TB，TP 可平行重畫，PF 留時間討論等號。暫時只完成一張就報 1/3，不等待其他票，也不以多數決放行。
3. **第 3 個工作天：逐票寫決定。** 簽核紀錄最少填：`票號｜產品 SHA／輸入雜湊｜覆核人及獨立性｜本人底稿與日期｜差異及處置｜可接受範圍／排除項｜工程、覆核、QA 三角色確認`。每票只選「接受指定範圍／待補證／退回修正」。影響票內數值、控制工況或局部／整體狀態的差異，不能以備註帶過。開發者另票修正後，用原輸入在新 SHA 重驗；其他票由覆核者記錄影響判斷。原始預期與先前失敗紀錄保留。

**D3 不用等 iPhone；D6 要等正式放行。** 三票具名接受並確認原定範本可用後，才把 D3 交作正式 D4／D5 的依據。D4 的六故障技術證據已有，人工批准仍另列；D5 的實機 iPhone Safari 可在手算期間並行安排。兩者正式放行才重排 D6。這三張票不解除受影響樓板抗剪／沖切路徑的禁用、不批准部署，也不結清過往已發計算書。[1] [13] [14] [15]

## References

[1]: https://github.com/Dicky818/hk-struct-viz/blob/2ce6a522241947d141c7664c40ef3e959125112f/docs/audits/phase-1-d3-d5-acceptance.md#L7-L33 "D3 原定簽核、範本及 D4、D5 進場條件"
[2]: https://github.com/Dicky818/hk-struct-viz/blob/2ce6a522241947d141c7664c40ef3e959125112f/docs/audits/phase-1-d3/engineering/TB-ENV-ticket.md "D3-TB 原始工程票與空白簽核欄"
[3]: https://github.com/Dicky818/hk-struct-viz/blob/2ce6a522241947d141c7664c40ef3e959125112f/docs/audits/phase-1-d3/engineering/TP08-ticket.md "D3-TP 原始工程票、幾何及覆核欄"
[4]: https://github.com/Dicky818/hk-struct-viz/blob/2ce6a522241947d141c7664c40ef3e959125112f/docs/audits/phase-1-d3/engineering/PF1-ticket.md "D3-PF 原始工程票、模型假設與覆核欄"
[5]: https://github.com/Dicky818/hk-struct-viz/blob/2ce6a522241947d141c7664c40ef3e959125112f/docs/audits/phase-1-d3/engineering/README.md "九份固定輸入、原來的 615 項與額外漏欄診斷"
[6]: https://github.com/Dicky818/hk-struct-viz/blob/c2bc5089edd01442130318a3b90dd5ceab2f4c34/docs/audits/beam-jump-sides/final-product/d3.raw.json#L1-L30 "產品 9c3397f 的 D3 重播、漏欄診斷及退出狀態"
[7]: https://github.com/Dicky818/hk-struct-viz/blob/9c3397f57746a60a3f9fbbdbc4af29b6cb029e3b/docs/audits/remediation-integrated/tools/replay_d3.py#L14-L23 "重播工具並不讀取人工簽核紀錄"
[8]: https://github.com/Dicky818/hk-struct-viz/blob/2ce6a522241947d141c7664c40ef3e959125112f/docs/audits/phase-1-d3-d5-cross/REPORT.md#L3-L33 "舊固定產品的九個案例、畫面及原生 A4 補驗"
[9]: https://github.com/Dicky818/hk-struct-viz/pull/8 "v0.16.6 候選產品與已部署版本的區分"
[10]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e_amendment202404.pdf#page=9 "屋宇署混凝土作業守則 2024 年 4 月修訂：接觸承壓"
[11]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=89 "屋宇署混凝土作業守則 2013 年 2020 年版：第 6.1.5.7 條及圖 6.14"
[12]: https://github.com/Dicky818/hk-struct-viz/blob/9c3397f57746a60a3f9fbbdbc4af29b6cb029e3b/docs/audits/remediation-w5/REPORT.md#L25-L49 "W5 的真等號試驗、待工程定案項目及開孔限制"
[13]: https://github.com/Dicky818/hk-struct-viz/blob/c2bc5089edd01442130318a3b90dd5ceab2f4c34/docs/audits/beam-jump-sides/final-product/d4.json "候選 D4 技術重播及人工批准狀態"
[14]: https://github.com/Dicky818/hk-struct-viz/blob/94d3921111d9a94d9c0653cbba01eb0db5b5cd45/docs/audits/d5-station-v2/REPORT.md "D5 自動驗收與待驗的實體 iPhone Safari"
[15]: https://github.com/Dicky818/hk-struct-viz/blob/9c3397f57746a60a3f9fbbdbc4af29b6cb029e3b/docs/audits/remediation-w2/REPORT.md "受影響樓板路徑的獨立使用限制與歷史個案處置"
