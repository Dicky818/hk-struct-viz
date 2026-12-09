# HKStructViz v0.16.5｜D5 四項選站紅項：原因與修復方案

**四項紅項首先要修 D5 測試，而不是改梁的內力計算。** `3D` 檢查舊原始碼，`VALUES` 和 `UNITS` 檢查舊顯示格式；`REVERSE` 根本沒有點擊模型。我在公開版 `feaca59` 重播，四項所針對的基本行為在均布荷載例均有直接證據。另用跨中集中荷載，則重現一個真實的產品問題：「上一站」未能由剪力跳點右側移至左側。建議分成測試修復與產品修復兩張票，不能用前者結清後者。[1] [2] [3] [4]

## 為甚麼是這四項？

原 D5 的 44 項全部通過。新增矩陣共 117 行，112 通過、4 失敗、1 待實機；116 個自動項均有執行，沒有執行例外。這份封存重播針對候選 `e86a471`；只調整 D1 對版號的預期，沒有修改 D5 的斷言。它與發布提交 `feaca59` 的 `src/` 相同。本次公開站抽查不是重跑整套 D5。[2] [5] [6]

**1．`D5-STATION-3D`：檢查 JSX 的寫法，沒有量切面。** 舊測試要求畫面出現 `x = 1.50 m`，而 `BeamViewport3D.tsx` 必須包含 `position={[hoverX - L / 2, 0, 0]}`。修正前確曾顯示 1.49 m；修正後標籤已正確，但實際切面移到 `BeamStationScene.tsx`，使用 `section.worldX`，所以舊測試仍紅。其紀錄中的 `worldX: -1.5` 是測試預填的常數，不是量測值。[1] [2] [7] [8]

**替代斷言：** 真正從 BMD、SFD、AFD 各選一次非跨中位置，等候場景更新。從 Three.js 切面物件讀 `getWorldPosition()`，與獨立預期 `x − L/2` 比對；同時核對場景與畫面的 `stationId`，以及三圖各有且只有一條對應游標。點在兩站之間時，切面與讀數都必須吸附同一個已求解站。把切面故意偏移 0.01 m、保留正確文字，這一行仍須失敗。

**2．`D5-STATION-VALUES`：把包絡字串當作同工況內力。** 舊斷言尋找 `M=[33.8,33.8]`、`V=[15.0,15.0]` 及整個結果區內的 `Nd`，不是逐項數值比較；`0.051` 只寫入紀錄，沒有參與判定。舊版曾靠此格式通過。新版明示 `QA-UDL` 第 16 站：`M=33.75 kN·m`、`V=15.00 kN`、`N=100.00 kN`，反而失敗。在單一工況，包絡上下限相等，舊測試即使取錯來源也可以綠燈。[1] [2] [7] [9]

**替代斷言：** 保留獨立的 `VALUES` 行。明確選定工況，同時鎖定工況、站索引及側別，從三個選站欄位讀未取整的 `data-value`，再檢查人眼看見的值。沿用獨立手算原值容差：彎矩 0.0001 kN·m，剪力與軸力各 0.0001 kN；這不是設計判定的容差。加入 `QA-HALF`：同一 1.50 m 位置應為 **16.875 kN·m、+7.5 kN、−100 kN**，彎矩顯示 16.88。即使讀數來自另一工況的包絡而數字貌似合理，也必須報錯。包絡模式另驗標示，不當作同時作用組。[9] [10]

**3．`D5-STATION-UNITS`：把單位綁死在舊括號、拼法及小數位。** 舊行要求 `M=[…]` 後有 `kNm`、`V=[…]` 後有 `kN`，並且找到精確字串 `Nd=100.0 kN`。現在顯示的是同站的 `M=33.75 kN·m`、`V=15.00 kN`、`N=100.00 kN (+C/−T)`；改變空格或小數位不會改變物理量。[1] [2] [9]

**替代斷言：** 分別讀 `beam-action-M`、`-V`、`-N` 的可見文字，解析「符號、帶正負數值、完整單位」。M 必須是力矩，V 和 N 必須是力；只正規化允許的空白或等價乘號，不用 `contains('kN')`，否則 `kN/m` 也會通過。再從原生 A4 PDF 的**同一工況、同一站段落**讀回三者，避免別處剛好有相同數字或單位。刪除 M 的 `·m`、把 V 改為 `kN/m`，即使原始數字仍正確，`UNITS` 也必須轉紅。[10]

**4．`D5-STATION-REVERSE`：固定寫 `False`，不是點選結果。** 舊 runner 每次都記錄「沒有 station-picking handler」，沒有對 canvas 發出操作。現行版本會把點擊射線投向未變形梁的分析包絡，只有命中才更新選站。公開站實測，從 1.50 m 點至 4.50 m，切面世界 X 由 −1.50 移至 +1.50 m；三圖游標同步移動，原始剪力從 +15 變成 −15 kN。左右兩站彎矩相同，只驗彎矩會漏掉沒有移站的故障。[1] [3] [8]

**替代斷言：** 先由 SVG 選左站，再對相機投影後的右站發出真正的 canvas 點擊，不直接寫入介面狀態。必須同時看到命中梁體、站號改變、工況不變、剪力反號、切面及三個游標到位；再由 SFD 點回左站。未命中或拖動超過 5 像素不應換站。分開測滑鼠移經與點擊，避免只有 hover 有效也算通過。W4 曾分別停用命中及狀態更新，兩個反例均因站號未變而被抓到；那是當時的 17 項測試，不是最終 18 項或正式 D5 的突變成績。[8] [10] [11]

## 用手算拆開「正常選站」和「剪力跳點」

已重播的正常例是 6 m 簡支梁，自重關閉，全跨均布荷載 10 kN/m，另加壓力 100 kN。由平衡得兩端反力各 30 kN；從左支座量 `x`，有 `M(x)=30x−10x²/2`、`V(x)=30−10x`。在 1.50 m 與 4.50 m，彎矩同為 +33.75 kN·m、軸力同為 +100 kN，只有剪力由 +15 轉為 −15 kN。這是靜力學手算，不依賴應用程式產生預期值。[3] [12]

**另外實測失敗的是「同一位置、不同側」的選站。** 保留上述輸入，在跨中另加向下 60 kN 集中荷載。反力各為 `(10×6+60)/2=60 kN`。在 3.00 m，`V左=60−10×3=+30 kN`，`V右=+30−60=−30 kN`；兩側彎矩同為 `60×3−10×3²/2=135 kN·m`。公開站先選 3.00 m，顯示 `#33:right`、−30.00 kN；按一次 **Previous sample**，站號與剪力完全沒有改變。[4]

原因可追至「上一站」只傳回 `x`；相鄰樣本同為 3.00 m 時，選站器會再次選最右索引。**這證明按鈕在此例不能選到左限，並非證明整體反力或全梁設計包絡算錯。** 產品修復應保留「工況＋結果版本＋站索引＋物理側別」，不能只存 `x`。滑鼠點中跳點可維持明確的預設側；上一站／下一站、畫面及 A4 應能區分 `3.00 m⁻` 與 `3.00 m⁺`。若求解器沒有提供某側，直接標示「該側未提供」，不可插值補造。修好前，不能以此位置顯示的一個剪力代表兩側。[4] [13] [14]

## 分兩票修，不覆寫舊成績

1. **QA 票：更新遷移分支的正式 D5 runner。** 在 `migration/phase-1-core-skills` 保留舊 runner、雜湊、手算檔和每行原始結果；另版只替換以上四個判定，四個 ID 與 117 行分母不變。原 `CURSORS` 已通過，不屬四個紅項；`EVIDENCE` 是載入預期檔的記錄，不是工程驗證。W4 的 18/18 可借用操作，但其數值檢查分散在 `W4-SVG-*` 等行，不能貼成正式 `D5-STATION-VALUES=PASS`。[1] [2] [10]
2. **先證明新測試會紅，再驗它會綠。** 在隔離副本注入切面偏移、工況混值／剪力取絕對值、錯單位、停用命中、只發事件不更新選站。每個反例都須成功建置，再由指定檢查以預定錯因失敗；每次還原均要轉綠。記錄 runner 與產品各自的 SHA、fixture 雜湊、瀏覽器版本、原始值及 PDF。不把測試器錯誤、無 WebGL 或未執行當作產品 FAIL 或 PASS。
3. **產品票：修跳點側別，獨立覆核。** 先把上述 60 kN 例固定為失敗測試，再改選站身份。驗收由右站按「上一站」可到左站，返回右站可重現，兩側相差正好 60 kN，彎矩不跳；在同一份原生 A4 的指定截面欄位核對所選側。另加內支座反力跳點作對照。這些新案例獨立計數，不冒充原 117 行已有的覆蓋。
4. **放行分開記帳。** 先以公開版本 `feaca59` 對照舊／新 runner；產品票合併後，在最終同一 SHA 再跑全矩陣。自動部分目標是原 44/44、新增 116/116 通過、零例外；餘下 1/117 要在實體 iPhone Safari 留下操作及列印記錄。結果只在實跑後更新。即使四行轉綠，D3 三份具名工程簽核、D6 暫緩及受影響樓板禁用狀態也各自維持，不能由這次測試解除。[5] [6]

## References

[1]: https://github.com/Dicky818/hk-struct-viz/blob/2ce6a522241947d141c7664c40ef3e959125112f/skills/hkstructviz-element-layout/scripts/run_d5_browser_qa.py#L249-L266 "正式 D5 舊斷言原碼"
[2]: https://github.com/Dicky818/hk-struct-viz/blob/feaca59b2ebf4692f223f446b721a80baf58b581/docs/audits/remediation-integrated/fixed/d5-final/additional-results.json#L74-L225 "候選版逐行原始結果"
[3]: https://github.com/Dicky818/hk-struct-viz/blob/d32dc2efde7046986d61083bbee372a215dfdaf6/docs/audits/d5-station-diagnosis/live-stations.json "本次公開站正常選站及 raycast 唯讀量測"
[4]: https://github.com/Dicky818/hk-struct-viz/blob/d32dc2efde7046986d61083bbee372a215dfdaf6/docs/audits/d5-station-diagnosis/live-jump.json "本次公開站跨中集中荷載跳點重現"
[5]: https://github.com/Dicky818/hk-struct-viz/blob/feaca59b2ebf4692f223f446b721a80baf58b581/docs/audits/remediation-integrated/fixed/d5-final/execution.json "D5 分母、執行目標及結果"
[6]: https://github.com/Dicky818/hk-struct-viz/blob/feaca59b2ebf4692f223f446b721a80baf58b581/docs/audits/remediation-integrated/REPORT.md#L24-L39 "工程使用限制及固定版重播範圍"
[7]: https://github.com/Dicky818/hk-struct-viz/blob/feaca59b2ebf4692f223f446b721a80baf58b581/docs/audits/remediation-integrated/controls/d5-before/additional-results.json#L72-L223 "修復前選站實測對照"
[8]: https://github.com/Dicky818/hk-struct-viz/blob/feaca59b2ebf4692f223f446b721a80baf58b581/src/components/BeamStationScene.tsx#L25-L78 "實際射線命中及切面世界座標"
[9]: https://github.com/Dicky818/hk-struct-viz/blob/feaca59b2ebf4692f223f446b721a80baf58b581/src/components/ForceDiagrams.tsx#L195-L225 "同工況讀數與獨立包絡的顯示"
[10]: https://github.com/Dicky818/hk-struct-viz/blob/feaca59b2ebf4692f223f446b721a80baf58b581/docs/audits/remediation-w4/run_focused.py#L42-L109 "W4 瀏覽器的實際斷言和原生 PDF 驗證"
[11]: https://github.com/Dicky818/hk-struct-viz/blob/feaca59b2ebf4692f223f446b721a80baf58b581/docs/audits/remediation-w4/REPORT.md#L34-L48 "兩個突變反例與最終測試分母的差別"
[12]: https://github.com/Dicky818/hk-struct-viz/blob/feaca59b2ebf4692f223f446b721a80baf58b581/docs/audits/remediation-w4/station-expected.json "固定手算預期、座標與容差"
[13]: https://github.com/Dicky818/hk-struct-viz/blob/feaca59b2ebf4692f223f446b721a80baf58b581/src/engine/beamSectionSelection.ts#L11-L29 "重複座標選最右索引及站身份"
[14]: https://github.com/Dicky818/hk-struct-viz/blob/feaca59b2ebf4692f223f446b721a80baf58b581/src/components/ForceDiagrams.tsx#L243-L248 "上一站與下一站只傳回座標"
