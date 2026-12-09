# 重播方法 · Reproduce the audit

最簡單的方式不需安裝工具：在 GitHub Pages 的 **Import** 選取任一 `*.hkstruct.json`，開啟梁或板工作區。`*.solver.json`、`expected.json`、`screen-print.json` 是證據，不是可匯入專案檔。`qa/runs/` 附未修改原生 Chromium A4；裡面的 PASS 可能就是反例，請連同審查結果閱讀。

用命令列時，另檢出產品標籤。保留審核資料夾原有的 `beam/plate/qa/...` 結構：

```bash
git clone --branch v0.15.1 --depth 1 https://github.com/Dicky818/hk-struct-viz.git hk-struct-viz-v0151
cd hk-struct-viz-v0151 && npm ci
REPO="$PWD"; AUDIT=/path/to/extracted/audit
python3 "$AUDIT/beam/reference.py"
python3 "$AUDIT/envelope/reference.py"
python3 "$AUDIT/plate/oracle.py"  # regenerate independent values and slab fixtures
python3 "$AUDIT/small-moment/check.py"
npx --yes tsx "$AUDIT/qa/replay_case.cjs" "$REPO" "$AUDIT/small-moment/TP-M800.hkstruct.json" > /tmp/m800-actual.json
```

`replay_case.cjs` 固定 SHA，只讀取原版引擎，不從手算程式取值。要重跑瀏覽器，安裝 Python Playwright、Chromium 及 Poppler 的 `pdftotext`、`pdfinfo`。執行 `python3 "$AUDIT/qa/screen_print.py" "$AUDIT/small-moment/TP-M800.hkstruct.json"`。不指定案例則重播全部獨立輸入。程式以正式站原生 A4 頁首核對 SHA；未來線上已換版時，舊版斷言應停止，而非靜默改用新版本。

以 `python3 "$AUDIT/qa/summarize.py"` 重新驗證各原生 PDF 的數字和 `qa/parity.md`。原始瀏覽器輸出的 PDF 有各自的版本、欄位與份數，不能用截圖或模擬的列印事件替代。手機資料以 `mobile/final-*` 為正式量測；Linux WebKit 及程式捲動的限制列於 `mobile/mobile.md`。本包沒有附第三方守則、手冊全文或其章節抽取，按 `sources/README.md` 的官方 PDF 頁碼查閱。

`beam/BEAM-threshold-{below,above}.hkstruct.json` 亦以原作者檔名保留。其 `inputs` 分別與 `micro/TB-STRICT-{below,above}.hkstruct.json` 完全相同，瀏覽器驗收只計為兩個，而非四個獨立案例。
