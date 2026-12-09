# W4：同站讀數與真正三維選站

W4 的梁 SVG／canvas 雙向選站已實作。最後 focused Chromium 實測為 18/18；自動結果記為 EXECUTED。W4 全範圍驗收仍為 HOLD：真實荷載跳點左右側的瀏覽器案例，以及 W3 合併後的無效幾何清除，尚未執行。獨立工程覆核者尚未簽署站點／跳點契約。

## 選站契約與改動

`station-expected.json` 固定獨立力學預期。6 m 梁承受 10 kN/m，左支座反力為 30 kN。x=1.50 m 的 M／V／N 分別為 +33.75 kN·m、+15 kN、+100 kN。x=4.50 m 的剪力為 −15 kN。第二工況 QA-HALF 的 UDL 減半，軸力改為拉力 −100 kN；x=1.50 m 的彎矩為 16.875 kN·m。

採最近已求解站吸附，不作插值，也不由顯示值反算。超出端點的 SVG 座標夾至端點。等距與重複 x 取最右索引。共用 `selectBeamSection` 回傳原 solver sample 的物件參照。身份為本次 result revision、caseId、索引及 side。此 revision 為執行期身份，不是 Git SHA，亦不跨重開保存。

SVG 游標、3D 切面、M／V／N 與同站 A4 都用上述 sample。M／V／N 各自緊接單位。選定實際工況顯示該工況值，不再把全部工況範圍當成選定工況讀數。包絡模式明示每個作用為獨立包絡，不能作同時作用組。

canvas 的原生 pointerdown／move／up 經 Three.js Raycaster 命中 `beam-analytical-picking-envelope` 才 dispatch 選站。這是中心化的未變形梁體包絡，與 DOM 疊加選站區不同；在 Deformed／Heatmap 模式仍按未變形分析截面選站。拖動以整段手勢最大距離判斷，超過 5 px 不選，故拖出去再回原點亦不誤選。HTML telemetry 只輸出實際切面 group world position 及相機投影，不提供寫入 store 的通道。

幾何 span／width／depth 改變會清除既有選站。工況切換保留 x，但產生新 revision／caseId，更新實際同工況作用。游標為暫態，不新增 saved-file 欄位：匯出／重開後以真正 SVG 指標重新選站，驗證原始輸入與讀數相同。沒有聲稱 saved-file 保存游標。

## 最後瀏覽器證據

`final-verified/results.json`：18/18，退出碼 0，console／pageerror 為空。每張 BMD／SFD／AFD 都先真點 4.50 m，再真點 1.50 m，斷言站號改變；事件包含來源圖名及 client 座標。

真正 canvas 點擊把站號從 `1:QA-UDL:16:sample` 改成 `1:QA-UDL:48:sample`。原始剪力從 +15 改成 −15 kN。實測命中點為約 `[1.500000123, -0.000000135, 0.5]` m，命中距離約 4.420052509 m。切面實際 world position 由 `[-1.5,0,0]` 變為 `[1.5,0,0]`。三圖的 cyan 游標 x 由 163.5 變為 390.5 SVG units。`scene-before.json`、`scene-after.json` 保存相機、投影及實際 group 座標。

同一 browser 隨後拖動 65×25 px 並回原點，站號不變；gesture 日誌記錄最大 travel >5。再從 SFD 點回 1.50 m，完成 SVG→canvas→SVG 往返。另測反號工況、兩端點、匯出 fresh-page 重開、3 m 幾何變更與清站。原生 PDF 與 extracted text 的具名截面都是 QA-UDL #16、x=1.50 m，M=33.75 kN·m、V=15.00 kN、N=100.00 kN。

### 舊四項逐一對應

| 封存 ID | 新斷言 | 最後結果 | 證據 |
|---|---|---|---|
| D5-STATION-3D | actualCutWorld 是 −1.5 m；身份與 SVG 相同 | PASS | final-verified/scene-before.json、results.json |
| D5-STATION-CURSORS | 三圖都精確 163.5 SVG units，容差 0.0001 | PASS | final-verified/results.json |
| D5-STATION-UNITS | 逐個 M／V／N selected value 有正確單位及 raw data-value | PASS | final-verified/results.json、after-reverse.png |
| D5-STATION-REVERSE | 真 raycast 命中、站號改變、負剪力及反向 SVG／切面同步 | PASS | final-verified/results.json、scene-after.json、video/ |

沒有修改封存 D5 runner 的 REVERSE=False。其 SHA256 為 `01c576facaf613c3389b3702c0e023f57475c842fa8c1ca4cd118e5ae5aad790`。原封存 station-expected.json 的 SHA256 為 `8d734d050e86493059c481f882cdd1c581c9dc2481e306af5737ad1c0a67995b`。新斷言獨立執行，不將舊 runner 的結果改成 PASS。

## 單元、反例與復原

新 focused Vitest 為 12/12，`final-unit-focused.log` 保存最後重播。最後全套 Vitest 為 661/661、54 files，`final-unit-full.log` 保存實測，退出碼 0。較早的 `unit-full.log` 亦保留。最後 production build 成功，`final-build.log` 保存輸出。`tsc --noEmit` 成功。

`run_mutations.py` 真正修改獨用工作樹中的 BeamStationScene，分別停用 raycast hit 與 onSelect dispatcher。兩種候選都成功編譯，同一 focused runner 的 D5-STATION-REVERSE 都因實際站號未改而 FAIL，檢出 2/2。dispatcher 停用時即使選站事件存在，實際 DOM 站號未變仍 FAIL。兩輪各自保存 manifest／影片／結果。復原重建後 `restored-run` 17/17；最後增強三圖逐一選站及 PDF 文字斷言後 `final-verified` 18/18。反例輪使用當時 17 項 runner，不能報成最後 18 項的反例分母。

首輪 `run-01` 左端點失敗；第二輪 `run-02` valid geometry import-clear 失敗。這些結果與影片保留，未覆寫。第三輪 17/17；最後 18/18 是新增 PDF 文字斷言後的分母。

額外執行既有 startup budget script 退出 1：`Entry and Beam workspace must exist in build manifest`。這是該 script 的 manifest 定位前提失敗，未得到容量通過結果；`startup-budget.log` 保存原錯誤。本輪沒有更改 budget script 或發布配置。

## 仍需合併驗證的範圍

真實 point load／support jump 的左右側沒有瀏覽器測例。12 項單元包含合成重複 x 右側契約及可用左限 sample 的分離，但不表示現有 beam solver 在每個跳點都有兩側 sample。沒有添加 solver 內力值或把不存在的側值補成可信結果。

W3 無效幾何閘門在另一工作樹；本工作樹沒有 W3 修復。無效→清除／卸載→還原，以及無效時 A4 清除，要在合併候選再測。現有 W4 valid-import 清站通過不替代無效幾何驗收。W4 patch 的 BeamWorkspace 修改只增加 print readout 與末端橋接，沒有改 validation／solver／store，便於與 W3 合併。

沒有执行實機 iPhone、整個舊 D5 矩陣或具名工程覆核。沒有改版本、changelog、README，沒有 commit／push／部署。

## 重做命令

在 `/home/ubuntu/hksv-repair-w4` 執行：

```bash
npm run build
npx vitest run src/engine/__tests__/beamSectionSelection.test.ts
npm test
python3 docs/audits/remediation-w4/run_focused.py --out docs/audits/remediation-w4/new-run --port 5394
python3 docs/audits/remediation-w4/run_mutations.py --out docs/audits/remediation-w4/new-mutations
```

focused runner 只啟動獨用 localhost preview 和自己的 headless Chromium，結束會關 browser 及 owned server。out 必須是空目錄。mutation runner 的最後版本亦要求新空 --out 目錄；原反例結果保留在 mutation-* 目錄，當時的 runner hash 在各 manifest 內。每輪 manifest 綁完整 HEAD、dirty diff 清單、src／fixture／runner／lockfile hashes 及 production artifacts；未 commit 的候選以這些檔案身份區分。
