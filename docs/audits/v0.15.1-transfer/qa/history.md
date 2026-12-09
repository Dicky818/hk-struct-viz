# 舊計算書如何處理 · Historical impact

v0.15.0 首次加入兩個轉換分支（commit [`bb89b1f`](https://github.com/Dicky818/hk-struct-viz/commit/bb89b1f20fa5d5729b6d28792218a6e901c152e8)）。與受測 v0.15.1（[`7377333`](https://github.com/Dicky818/hk-struct-viz/commit/7377333ac3e3ece53b9acd77e1cb4e498b469531)）比較，`beamSolver.ts`、`slabSolver.ts`、`transferBeamDesign.ts`、`transferSlabDesign.ts` 的四個 Git blob ID 均一致。因此停用建議同時覆蓋這兩個版本的轉換專項，不建議回退到 v0.15.0。v0.14.0 沒有這兩個分支；這不構成其他構件已驗證的聲明。

1. 由計算書持有人／項目工程師在下次引用前，列出曾用這兩個版本製作的轉換梁、轉換板存檔和已發出 A4。先保留原檔、版號、荷載工況、日期及已傳送對象；不要覆寫原件。未提供實際工程檔或收件人清單，受影響工程總數未知。
2. 對梁，從每一個啟用工況分開取同一柱位置的集中荷載、支座反力與節點內力，檢查附加集中力、換序及拉桿實配。對板，先重建支承數目、相鄰板、自由邊、孔位、每條反力和兩面的有效高度，再分開檢算上下柱面及各必要周界。無圖則及同工況反力證據的案例保持「未解決」。
3. 每個舊案例由項目工程師記錄四選一：有證據排除、受影響但不改判、受影響須行動、未解決。涉及已發出設計或施工的，交負責該設計的註冊結構工程師（RSE）覆核並決定通知／更正。不因後續版本成功部署而結案。
4. 發布負責人可就「新版本可恢復使用」另行簽核。歷史個案的處置另有一張清單及負責人；本次未對任何真實工程簽署復用或結案。

查核方式：`git ls-tree -r <tag> -- src/engine/beamSolver.ts src/engine/slabSolver.ts src/engine/transferBeamDesign.ts src/engine/transferSlabDesign.ts`。已發布 v0.15.1 的 [效能測試附件](https://github.com/Dicky818/hk-struct-viz/releases/tag/v0.15.1)仍是效能和 UI 回歸記錄，不能取代本次局部工程反例。
