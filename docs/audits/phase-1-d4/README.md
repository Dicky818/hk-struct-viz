# D4｜六種錯誤可重現檢出；正式驗收未放行

最終技術演練取得原審計 **20/20**、新增 **13/13**，六種突變均因指定斷言及指定原因被檢出。每次復原後兩組審計全綠，最終未注入重跑亦全綠。具名獨立工程覆核者未到位；D3 票未獲人工簽核。本紀錄維持 `humanSignoff=false`、`formalD4=false`，不批准恢復採用受影響樓板抗剪結果。

## 候選及證據

2026-12-09 香港時間執行，候選 HEAD 為 `e657cf9bc1bba714058313c9f5b15bc4f438aa3e`。本次是新增測試腳本的 **working-tree overlay 技術演練**，不是最終提交的乾淨 clone 驗收。求解器、原審計、D2 腳本及 dependency manifests 均逐檔吻合該 commit；新增腳本 SHA 另見 [execution.json](rehearsal-final/execution.json)。其他代理的 D3／D5 工作樹變動只列作執行時狀態，未由本工作修改。

全 `src` 檔案 SHA map 的排序 JSON 指紋，執行前後同為：

```text
c7c86a3eb3e18549e0598023ba48afb2ac35cb9dbb01d4ee0d3973c2af785011
```

環境為 Node `v22.23.4`、Python `3.12.3`、tsx `4.23.15`。最終主入口退出 `0`。新增斷言為 M5 四項，以及 M6 三個界線各三項；完整 ID、原始值及期望見 [baseline-findings.json](rehearsal-final/baseline-findings.json)。五份可載入 BeamInputs 與各自 SHA 見 [fixed-inputs.json](rehearsal-final/fixed-inputs.json)。每輪輸入逐物件相同，六個突變沒有挑選個別綠燈拼湊。

## 六種指定錯因

| 突變 | 精確目標斷言與實際錯誤 | 舊／新審計退出碼 |
|---|---|---|
| M1 漏梁自重 | `PILOT-A (A2 SW=ON, extra=7, SW=3)`；總荷載變成 7 kN/m，左右反力各 21 kN，跨中彎矩 31.5 kN·m。 | `2 / 0` |
| M2 柱 `<15` 放寬 | `PILOT-B ((15.00, 14.99) -> SLENDER X)`；實際變成短柱，`MaddX=0`。鏡像 Y 界線亦失敗。 | `2 / 0` |
| M3 任一軸改兩軸 | 同一 X 界線；X 已長細但整體 `isSlender=false`，X 額外彎矩仍為 54 kN·m。鏡像及 Y=15.01 亦失敗。 | `2 / 0` |
| M4 最後工況取代包絡 | `PILOT-C (Combined Case C governs & order-invariant)`；`[C,B,A]` 錯取 `LC-A`。首工況 tie 斷言亦失敗。 | `2 / 0` |
| M5 假整體 PASS | `D4-M5-GLOBAL-NOT_ASSESSED`；停用重載 LC-B，LC-A 的局部仍 `PASS`，未評估清單非空；三個全局欄位卻均變成 `PASS`。重載 B 的 FAIL 控制仍通過。 | `0 / 2` |
| M6 比率加 `1e-6` | `D4-M6-ABOVE-LOCAL`；原始 `r=1.0000005`，注入後局部錯判 `PASS`，RAW 與 ISOLATED 斷言仍通過。 | `0 / 2` |

M5 生產路徑有兩層範圍保護。突變明列同時改動 `transferBeamDesign.ts` 的全局分支及 `beamSolver.ts` 的整合回傳，構成一個複合 scope-gating 錯誤。首輪只注入第一層時，第二層仍保留整體 `NOT_ASSESSED`；該輪保留為 **5/6、退出 1**，見 [首輪紀錄](rehearsal-1/execution.json)。修正注入模型後完整第二輪為 6/6；最終入口加上輸入與腳本快照後再完整重跑，沒有改動產品。

M6 直接改生產 `failFlags` 的 `topBearingUtilRatio > 1.0` 為 `> 1.0 + 1e-6`。它是無量綱規則，不是 MPa 加容差。C50 的 `0.40 fcu=20 MPa`；承壓面積 `900×900=810000 mm²`。由 `Pd=r×20×810000÷1000` 得到以下真實求解器輸出：

| 原始比率 | Pd（kN） | 實測應力（MPa） | 未注入局部判定 |
|---:|---:|---:|---|
| 0.9999995 | 16199.9919 | 19.99999 | PASS |
| 1.0000000 | 16200 | 20 | PASS |
| 1.0000005 | 16200.008100000001 | 20.000010000000003 | FAIL |

三者顯示值均為 `1.00`。固定測試截面用 3000 mm 梁寬、40 根主筋及充足試定腹板鋼筋，隔離承壓界線；其他拉桿／壓桿／支座／剪力／腹板／傾角失敗條件全部為假。這些是技術測試輸入，沒有實配詳圖或工程合格簽核。`1e-12` 只核對數值重建，沒有進入判定界線。

每個突變的 diff、精確失敗全集、實際目標斷言、注入／復原 SHA、指紋及 stdout／stderr 均在 `rehearsal-final/M*-record.json` 與 `M*.diff`。復原後每輪舊／新退出碼為 `0 / 0`。缺檔、編譯崩潰、逾時、未完整執行或意外斷言均不計檢出；本輪沒有這些例外。

## D2-SLAB-01 事故仍可重現

使用原 D2 `slab-probe.ts`，只在復原的臨時副本執行；原檔未改。完整四例輸入及輸出見 [事故重播](rehearsal-final/D2-SLAB-01-results.json)。

深 C40 平板首沖切周長需求為 `0.5424007866183416 MPa`；舊抗力 `0.5619071109475648 MPa`，原判 `SAFE_NO_LINKS`／局部 `PASS`。同截面獨立無箍筋抗力僅 `0.4809948847354622 MPa`。

深 C40 單向密肋板需求為 `0.7117087764253685 MPa`；舊抗力 `0.7407347693690246 MPa`，原判肋 `PASS`。同截面獨立抗力 `0.6817364431032819 MPa`，按原分類器應為 `WARN`。

兩個原方向控制均重現：淺 C80 平板的原沖切 `WARN` 與獨立無箍筋通過方向相反；普通單向 C80 實心板繞過共用 helper，抗力與獨立值一致。四例樓板整體均為 `WARN`。這是 **2/2 已知局部假綠仍存在、2/2 原控制重現**，只列事故，沒有增加突變分子，也沒有產品通過或事故結案。

## 重播命令

在已準備依賴的現有工作區，以下單一入口會執行完整 20+13 基線、六個固定突變、逐次復原、最終基線及 D2 事故／控制；輸出資料夾必須尚不存在：

```bash
python3 skills/structural-calculation-audit/scripts/run_d4_rehearsal.py \
  --repo "$PWD" --candidate-sha "$(git rev-parse HEAD)" \
  --tsx /home/ubuntu/.npm/_npx/fd45a72a545557e9/node_modules/.bin/tsx \
  --out /tmp/hksv-d4-new-evidence
```

父代理保存最終候選 commit 後，須另跑以下乾淨、精確 SHA 命令。`CANDIDATE_SHA` 必須是包含新增腳本的完整 40 位 SHA，不可用本 overlay 的舊 SHA 代替。所有準備、安裝及測試都在新的 `/tmp` clone：

```bash
export SOURCE_REPO=/home/ubuntu/hksv-phase1
export CANDIDATE_SHA='<父代理最終候選完整40位SHA>'
RUN_ROOT=$(mktemp -d /tmp/hksv-d4-clean-XXXXXX)
git clone --no-hardlinks --no-checkout "$SOURCE_REPO" "$RUN_ROOT/repo"
git -C "$RUN_ROOT/repo" checkout --detach "$CANDIDATE_SHA"
(cd "$RUN_ROOT/repo" && npm ci)
npm install --prefix "$RUN_ROOT/tools" --no-save --package-lock=false tsx@4.23.15
(cd "$RUN_ROOT/repo" && \
  python3 skills/structural-calculation-audit/scripts/run_d4_rehearsal.py \
    --repo "$PWD" --candidate-sha "$CANDIDATE_SHA" --require-clean \
    --tsx "$RUN_ROOT/tools/node_modules/.bin/tsx" --out "$RUN_ROOT/evidence")
(cd "$RUN_ROOT/evidence" && sha256sum -c SHA256SUMS)
```

主入口本身不安裝或下載套件；`npm ci` 與工具安裝是明列的準備步驟。精確 SHA 不符、或 `--require-clean` 遇到污工作樹，均先退出 1，不注入也不建立證據目錄。兩個拒絕控制已實測，見 [precondition-controls.json](precondition-controls.json)。

## 技能驗證及剩餘閘門

更新後 `skills/structural-calculation-audit` 已通過 `quick_validate.py`，Python 語法亦通過；[validation.json](validation.json) 保存命令、輸出及退出碼。最終證據檔案可用 `rehearsal-final/SHA256SUMS` 核對，並保存實際執行腳本快照。

606 單元、tsc、7 案／46 欄遷移及 build 由父代理另外負責，本 D4 沒有代報其新成績。正式放行仍需已簽核 D3 票及具名工程覆核。D5 瀏覽器及 A4 未在本工作執行。D1、D2 紀錄、凍結 manifest 和兩個原入口全部原樣保留；本工作沒有提交、公開推送、更新已安裝技能或改產品計算碼。
