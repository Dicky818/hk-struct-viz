# D3 交審：已核實的技術準備（2026-12-09，香港時間）

此紀錄供工程負責人及 QA 使用。**已接受 0/3**；開票並不表示已有人接辦。首次派給覆核者時只提供所屬工單、該票附的三份固定輸入和[空白底稿](blank-independent-review.md)。先在受控位置封存本人初稿，再提供既有答案作比較。

| 證據 | 固定範圍 | 核對結果 |
|---|---|---|
| [D2 入口重播](https://github.com/Dicky818/hk-struct-viz/blob/2ce6a522241947d141c7664c40ef3e959125112f/docs/audits/phase-1-d3/engineering/d2-entry-replay.json) | 新舊入口對照同一組 D1 凍結檔 | 既有證據：7 個案例，兩個入口各吻合 46 個預期欄位。涵蓋搬檔一致性。 |
| [九份輸入的校驗清單](https://github.com/Dicky818/hk-struct-viz/blob/2ce6a522241947d141c7664c40ef3e959125112f/docs/audits/phase-1-d3/engineering/SHA256SUMS) | 原始輸入提交 `2ce6a522241947d141c7664c40ef3e959125112f` | 本輪以凍結檔計算 SHA-256，9/9 與清單吻合。基腳的完全漏欄診斷另外建立副本，不改原檔。 |
| [候選產品重播](https://github.com/Dicky818/hk-struct-viz/blob/c2bc5089edd01442130318a3b90dd5ceab2f4c34/docs/audits/beam-jump-sides/final-product/d3.json) | **受審產品 `9c3397f57746a60a3f9fbbdbc4af29b6cb029e3b`** | 既有重播：9 個輸入，615/615 結果吻合，退出碼 0；另列的基腳漏欄診斷已封鎖。`c2bc508` 是保存重播的提交，而非產品 SHA。 |
| [遷移分支的工作區範本契約](https://github.com/Dicky818/hk-struct-viz/blob/09f770bc0721096b2288c79771a6339cb44e024b/docs/audits/phase-1-d3/layout/check-template.cjs) | 文件／技能樹 `09f770bc0721096b2288c79771a6339cb44e024b`，並非受審產品樹 | 本輪重新執行合成 SSR 檢查，8/8 通過。核對 3D、圖表與列印共用同一筆未取整資料，以及無效或過期輸入不得保留舊結果；未測實機 WebGL／A4。 |

**如何計算簽核進度。** 按[原定出場標準](https://github.com/Dicky818/hk-struct-viz/blob/09f770bc0721096b2288c79771a6339cb44e024b/docs/audits/phase-1-d3-d5-acceptance.md#L7-L17)及[逐票決定程序](https://github.com/Dicky818/hk-struct-viz/blob/09f770bc0721096b2288c79771a6339cb44e024b/docs/audits/phase-1-d3/D3-review-assignment-templates.md#L49-L80)，一張票只在本人已封存底稿、逐項比對、所涉差異已處置，且覆核者、工程負責人及 QA／發布負責人各自確認接受範圍後，才算已接受。PF 外周沖切等號須有書面決定，或明列排除範圍及另票編號。三票接受且確認範本可用後才結束 D3。主管提名、提交初稿、逾期、關票或自動重播均不構成工程接受。
