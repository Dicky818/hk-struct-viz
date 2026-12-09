# W2：Table 6.3 修正已執行，D2-SLAB-01 工程依賴仍封鎖

W2 修正 slab 共用 helper 的 cap 與 floor。雙向板、平板及井字板仍禁止工程依賴。產品保留可編輯輸入，停止顯示這些模式的工程結果、局部安全標籤、配筋建議與 3D。其 A4 只列封鎖告示和未驗證原輸入。此候選未獲工程放行，亦未發布。

作者：Manus AI。日期：2026-12-09 香港時間。工作樹限於 `/home/ubuntu/hksv-repair-w2`，基線完整 SHA 為 `cc21fbbe7b3aec2baf1988dd3b724b864e8d033f`。候選為未提交變更，以 `manifest.json` 及 `SHA256SUMS` 識別。獨立工程覆核者、工程主管及發布負責人均待指定；`humanSignoff`、`formalApproval` 維持 false。

## 修正及產品封鎖

`src/engine/hkcpMaterials.ts` 的 `calcTable63Vc` 改為 cap80。無剪力筋 depth floor 改為 0.67；具資格最低箍筋分支 floor 改為 1.0。省略資格參數預設 false。C25 或以下使用基表，沒有高強度乘數。四個 slab 呼叫仍明確傳 false，沒有從所需筋量反推已裝箍筋，也沒有提高現有箍筋承載力。[1]

這次沒有改梁、柱、轉換板或牆的 helper。`scope-isolation.json` 記錄它們與基線逐位元相同。普通單向板 `slabShear.ts` 同樣未變。版本、changelog、專案 README 及套件檔未改；沒有 commit、push 或瀏覽器操作。

新增 `slabShearReliance.ts` 以輸入板型決定持續封鎖。它不採用需求／容量比或 persisted verdict 判斷能否恢復使用。`SlabWorkspace` 在受限模式卸載整個工程結果區，以免其他 PASS 卡片形成局部或全域安全印象。`SlabAnalysisPanel` 和 `SlabViewport3D` 各有相同防線，即使直接給它們空板帶或過期 PASS 結果亦不顯示安全／配筋答案。

`SlabShearHoldPrint` 常駐於受限模式，原生 Ctrl+P 不依賴點擊列印掣才建立封鎖內容。綜合 Project 報告的樓板列也改為 NOT ASSESSED，列 D2-SLAB-01 告示，不再展示受限樓板的 demand/capacity 摘要；其他構件列未改。

solver 保留未取整的局部數值供事故診斷，並回傳 `shearRelianceHold`：`diagnosticOnly=true`、`engineeringReliancePermitted=false`。局部數值狀態不是產品可採用 verdict。原本已知的數值 FAIL 仍保留為診斷；其他受限模式的整體 verdict 改為 NOT_ASSESSED。UI 及 A4 一律顯示持續封鎖，而不借 FAIL 或 WARN 清除限制。

## 原事故及控制例

四個原 ID、完整輸入及原始期望由最終 D4 JSON 原樣封存至 `sources/D2-SLAB-01-results.json`。新 `fixtures.json` 保存這些資料，沒有由修正後程式生成 expected。Table 6.3 guard 網格和托板外緣條件數值另用 Python 計算，於首次測試前封存於 `expectation-seal.json`。這是與產品獨立的算術期望；真人工程簽核仍未完成。

`flat-C40-deep` 的首圈 demand 保持 0.5424007866183416 MPa。vc 由原 0.5619071109475648 修正為 0.4809948847354622 MPa。原 SAFE_NO_LINKS 改為條件式 EQ_6_44；沿用既有筋量公式的首圈需求為 8042.574712643678 mm²。這個值不作實配／錨固／間距已合格聲明，產品不顯示可採用的配筋答案。

`flat-C80-shallow` 是反向控制。首圈 demand 保持 0.9998222222222224 MPa；vc 改為 1.0500141166428376 MPa。條件式首圈變為 SAFE_NO_LINKS，需求為零。產品仍封鎖，沒有把這個反向變化作恢復依賴理由。

`waffle-C40-deep-one-way` 肋 demand 保持 0.7117087764253685 MPa。vc 改為 0.6817364431032819 MPa；數值分類由 PASS 改為 WARN。`ordinary-one-way-C80` 排除控制保持 vc 0.7024850699928341 MPa，且不走共用 helper。另測 continuous、cantilever、simply-supported 三模式；本例頂／底筋相同，不把這三例當作全部筋層選擇已覆核。

新增托板外緣例固定普通板平均有效深度 745 mm、周界 20140 mm。條件式外緣 vc 為 0.4370128550498648 MPa。試驗明確區分普通板與柱周加厚深度，但沿用舊 0.75 頂筋假設，未批准其工程適用性。

`controls.json` 的補充 seal 不覆寫首次 seal。Y 控制採 Table 6.7 的 two-long-edges-discontinuous 方形板；X 控制採 two-short-edges-discontinuous 方形板。以不等 X/Y 鋼筋確認控制剪力及持續封鎖。[2] 測試刻意記錄現存 generic line vc 對削弱 Y 筋無反應，揭示尚未修好的 X-first 鋼筋配對，沒有把它當成正確工程期望。另有空板帶＋過期 PASS 注入，以及沖切等號仍封鎖的反例。

`candidate-results.json` 保存八例完整輸入、未取整數值、逐圈周界／應力／條件筋量、每肋及板帶資料、診斷狀態、hold metadata 與程式 hash。`capture.ts` 只擷取候選資料，不製造 expected。

## Red、green 與突變

首次新增 65 測例於未改產品執行：51 fail、14 pass，exit1，保存 `logs/red.log`。初輪 SSR 測試用了 Zustand creation-time snapshot，造成一個排除控制測試接錯預設輸入。修正測試專用 SSR store adapter 後，保留先前失敗日誌；它不模擬瀏覽器互動。

最終 69 測例在隔離舊產品重播為 55 fail、14 pass，exit1，見 `logs/red-final.json`。這個 old-product 重播採固定基線及目前測試檔。候選 green 為 69/69，exit0，見 `logs/green-final.json`。所有暫存副本都在 W2 工作樹內建立及刪除；未寫入其他 worktree。

專項分母為 48 helper guard、1 預設資格、4 原事故、1 外緣、1 非需求導向鋼筋、3 單向排除、6 受限模式 UI/A4、1 未誤封單向，以及 4 補充方向／空板帶／等號控制，合計 69。Rule／solver integration／SSR markup 均已执行。瀏覽器 E2E、原生列印 PDF 與實機分母均為 0；SSR 不作這些完成記錄。

四類突變另列 4/4：cap80→40 命中 C80 guard；floor 倒置命中深 C40 no-links guard；沖切頂筋換底筋命中 specified-top-steel 斷言；no-links 門檻放寬為 1.2vc 命中原 deep-C40 的 EQ_6_44 斷言。每次還原均重新 69/69 綠。編譯／import 錯誤沒有計作檢出。

首輪 threshold mutant 已使正確工程斷言失敗，但 runner 的指定名稱漏了一對引號，首輪記作未檢出。修正 matcher 後重新完整執行，首輪資料保留於 `mutation-execution-attempt1.json`；不是刪失敗或放寬工程斷言。最終結果為 `mutation-execution.json`，綁定最終候選 source hashes。

## 可重播命令及結果

從 `/home/ubuntu/hksv-repair-w2` 執行：

```bash
# 首次 expected 已封存，覆核時先驗 hash；不要覆写现有 seal。
npx vitest run src/engine/__tests__/slabRemediationW2.test.tsx
# 69/69；exit 0

python3 docs/audits/remediation-w2/replay-and-mutate.py
# 舊產品 red 14 pass / 55 fail；候選 green 69/69；4/4 mutants；4次還原69/69

npx tsc --noEmit
# exit 0

npx vitest run
# 最終 54 files、718/718；exit 0

npm run build
# production build 成功；exit 0

node_modules/.bin/vite-node docs/audits/remediation-w2/capture.ts
# 逐圈與每肋資料擷取；exit 0
```

命令 stdout/stderr、JSON assertions 及 exit 檔均在 `logs/`。最終全套記錄是 `full-vitest-final.log`，build 是 `build-final.log`。首次 714/714 是補充四項控制前的候選結果，沒有挪作最終分母。

## 未完項及覆核條件

方向／支承／有效受拉筋的同截面配對仍未修正。generic line 仍保留 X-first 及缺板帶 500 mm²/m fallback；測試只證明它們不能繞過產品封鎖。托板外緣 0.75 頂筋、柱周有效筋層／平均深度、筋延伸及錨固、實配箍筋／至少兩圈／間距均待具名工程覆核。不得採用條件式需求筋量作已安裝筋量。[1]

既有 helper 的最小深度與低 steel-ratio 表行 clamping 未在這輪改寫。這些不是合法幾何證據；W3 負責輸入失效停止求解。Table 6.3 全網格是 guard 算術，沒有擴大產品支援範圍。

沖切等號文字仍待工程覆核者定案：Cl. 6.1.5.7(d) 與 (f) 使用不同措辭。這輪沒有選其中一句解除等號限制。[1]

瀏覽器改數／切板型／匯入／分享／重開、3D WebGL runtime、原生 A4 pagination、手機及實機未執行。受限模式目前連抗彎／SLS 結果亦不展示，這是刻意避免部分結果造成安全暗示的保守產品限制。將來恢復個別結果區須另定可採用範圍，不可僅移除 banner。

真實舊案重播 0，母數未定，歷史處置仍 unresolved。產品候選測試完成記作 EXECUTED，獨立工程接受與恢復使用保持 STOP。發布批准和歷史事故結案須分開簽核。

## References

[1]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=63 "BD Concrete 2013, 2020 Edition — Table6.3 printed49/PDF63; punching printed72–74/PDF86–88"
[2]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=73 "BD Concrete 2013, 2020 Edition — Table6.7 printed59/PDF73"
