# D5 同一截面 v2：判定與重跑方法

D5 v2 保留既有測試 ID，以實際瀏覽器操作、已渲染的 Three.js 截面位置及原生 PDF 段落取代四項舊 predicate。最終固定版本的完整矩陣及五故障驗證尚未結束。本文只記錄方法與既有對照結果；最終數字及結論由 `REPORT.md` 補入。

## 固定來源與審核範圍

| 用途 | 固定 Git SHA |
| --- | --- |
| 最終 QA | `bb3a83f87818ca054ea125ddb1aef0680edc011e` |
| 修正產品 | `9c3397f57746a60a3f9fbbdbc4af29b6cb029e3b` |
| 正式版對照 | `feaca59b2ebf4692f223f446b721a80baf58b581`（`feaca59`） |

PR #7 及 #8 均為 draft。QA 與產品必須分開固定，不能以 QA checkout 的產品程式碼代替上述產品 SHA。本文的指令只供獨立重跑，文件編寫工作沒有執行它們，亦沒有 commit 或 push。

QA 的可執行 Python 原始碼位於 repository 根目錄下的 `skills/hkstructviz-element-layout/scripts/`：

- `run_d5_browser_qa.py`：完整矩陣及 `--station-only` 入口。
- `d5_station_checks.py`：兩種入口共用的測站判據。
- `test_d5_station_checks.py`：數值、單位及 PDF 標題識別的確定性測試。

本文以下的程式路徑均以 repository 根目錄為基準。證據連結則以本文所在目錄為基準。隔離五故障工具放在 [mutation-tools/](mutation-tools/)，須隨本審核證據包一併取得；不能假設單靠最終 QA SHA 已包含後補的審核文件與工具。編寫時該三個工具檔案與提供的 `/tmp/d5-mutwork/final-harness/` 同名檔案逐位元一致。重跑不依賴該臨時絕對路徑。

本次測站期望值來自簡支梁靜力平衡，不 import solver、不注入 store，也不改工程判定門檻。這是 D5 技術演練，不是 D3 工程覆核或 D4 簽署放行。實體 iPhone Safari 仍需具名操作與簽署，Linux WebKit 另列自動化分母。

## 四個既有 ID 的舊誤判與新判定

[舊 runner 對正式版的結果](legacy-release/additional-results.json)使用舊 predicate。[新版測站對同一正式版的結果](migrated-release/additional-results.json)保留相同 ID。以下的 PASS／FAIL 是這兩次既有對照紀錄，不是最終 QA／修正產品組合的驗證結論。

| 既有 ID | 舊 predicate 與舊紀錄 | v2 判據與既有新版紀錄 |
| --- | --- | --- |
| `D5-STATION-3D` | FAIL。要求 DOM 出現 `x = 1.50 m`，並在 `BeamViewport3D.tsx` 找到固定 `position={[hoverX - L / 2, 0, 0]}` 字串。程式重構或字串變動便可誤報，且原始碼字串沒有量到已渲染截面。 | PASS。以 `cut.current.getWorldPosition()` 取得真實截面 world position。核對 scene、畫面 station identity，以及三張 SVG 游標的實際座標。 |
| `D5-STATION-VALUES` | FAIL。硬找 `M=[33.8,33.8]`、`V=[15.0,15.0]` 和全域 `Nd` 字串。正式版實際顯示 `M=33.75`、`V=15.00`、`N=100.00`，舊 predicate 仍判失敗。 | PASS。逐欄讀取所選截面的 raw `data-value` 及可見 signed action，核對同一 case／index／side／x。加入右半跨負剪力及半荷載反向軸力控制。 |
| `D5-STATION-UNITS` | FAIL。仍以舊方括號格式匹配 M／V，並要求全域 `Nd=100.0 kN`。沒有逐欄量綱 parser，亦沒有绑定原生 PDF 同一截面段落。 | PASS。以完整欄位 parser 核對符號、signed value 及完整單位，再比對同一截面的 print DOM 與 PDF。 |
| `D5-STATION-REVERSE` | FAIL。直接 `record(..., False, ...)`，以固定文字稱沒有 picking handler；沒有實際點擊量測，因此無法辨別有／無功能。 | PASS。實際點擊 canvas 上投影目標，核對真 ray hit、state 改變、3D 截面及三張 SVG 同步；另測 hover、miss、拖動返回與 SVG 返回。 |

舊 REVERSE 是硬編碼失敗，不能用來證明舊產品缺少反向操作。舊 3D 只做字串與源碼比對，也不能用來證明截面真的放錯。上述改動修正的是 QA 的證據與判定方式。

[新版正式版執行紀錄](migrated-release/execution.json)記錄 D1 44 項已執行，新增矩陣有 116 項自動化 PASS 及 1 項 `MANUAL_REQUIRED`。該次紀錄的 `qaGitSHA` 為 `2ce6a52…`，另保存 helper SHA256；它不是最終 `bb3a83f…` 的乾淨 checkout 結果。最終版本須重新執行，不能沿用該次總數。

## 保留 D1 44 項，新增矩陣固定 117 項

`freeze()` 保留 `originalD1Denominator=44`。新增分母固定為 117，沒有因為替換四個 predicate 而新增或刪除 ID。

| 新增矩陣裝置 | 項數 |
| --- | ---: |
| Desktop Chromium 1440×900 | 32 |
| Chromium 360×800 | 21 |
| Chromium 390×844 | 21 |
| Linux WebKit 360×800 | 21 |
| Linux WebKit 390×844 | 21 |
| 實體 iPhone Safari | 1 |

完整矩陣涵蓋六個 desktop roundtrip／status／row 案例、Beam／Slab 無效輸入清除、測站同步、console、startup budget 和目標 build 指紋。Mobile 分別核對 sticky header、首屏 summary、零橫向溢出、44 px 操作目標、三個跳轉、真正分享 URL 的重開及輸入一致性，以及 3D 延後載入和啟用。

`D5-STATION-CURSORS` 保留原有三張 SVG 證據格式及原有 `<0.3 px` 判據。v2 的空間及反向測站另外使用 `0.0001 px` 比對。D1 原檔有 20 個 `assert_ok` 呼叫 AST 節點，實際迴圈執行分母仍是 44；AST 節點數不可取代執行項數。

`--station-only` 及 mutation focused adapter 都只執行測站相關列、console 與 target。其餘矩陣項目為 `NOT_EXECUTED`，D1 執行數為零。Focused 結果不能當作完整 44／117 矩陣結果。

## D1 顯示版本的可逆處理

完整入口讀取 `docs/audits/phase-1-d1/browser/original/runner-v0.16.0-exact.py`。只調整既有 fixture／PDF 輸出位置，並移除內層啟動與停止 preview 的區段，由外層 runner 管理隔離 preview。

D1 顯示版本由隔離產品的 `package.json` 取得。將適配後程式的 `v0.16.0` literal 代入該版本，再反向替換回 `v0.16.0`。反向結果必須與代入前逐位元相同，否則立即拋出錯誤。

`d1-version-rebinding.json` 保存 old／new、替換次數、before／after／reversed SHA256 及 `reversedExact`。`D5-AST` 比對原檔與反向版本程式的全部 `assert_ok` 呼叫 AST 列表。沒有改工程數值、允差、條件、assertion 或分母。適配後可執行碼另存為 `d1-adapted-executable.py`。

[既有可逆證據](migrated-release/d1-version-rebinding.json)與[舊版對照 adapter 紀錄](legacy-release/adapter.json)分開保留。新顯示版本不以跳過 D1 測試處理。

## 同一截面 identity 與獨立期望值

畫面 `beam-same-station` 的 `data-station-id` 必須符合 `revision:caseId:index:side`。其中 `side` 只接受 `sample`、`left` 或 `right`。case、index、side 必須與可見標籤一致，`data-x-m` 必須是有限 decimal。Scene 與 print DOM 必須帶回同一個完整 station ID。

Synthetic fixture 為單跨 6 m pinned–roller 梁。關閉自重，額外均佈荷載為 10 kN/m，點荷載為零；原有單 case fixture 保持不變。`QA-UDL` 使用 `gammaG=gammaGMin=1`、`gammaQ=0`，壓力為正，N=+100 kN。

獨立公式為 `R=wL/2`、`M(x)=Rx−wx²/2`、`V(x)=R−wx`。World position 為 `[x−L/2, 0, 0]`。SVG 游標為 `50+454x/6`。

| Case／截面 | M（kN·m） | V（kN） | N（kN） | World position（m） | SVG x（px） |
| --- | ---: | ---: | ---: | --- | ---: |
| QA-UDL／1.50 m | +33.75 | +15 | +100 | `[-1.5,0,0]` | 163.5 |
| QA-UDL／4.50 m | +33.75 | −15 | +100 | `[1.5,0,0]` | 390.5 |
| QA-HALF／1.50 m | +16.875 | +7.5 | −100 | `[-1.5,0,0]` | 163.5 |
| QA-HALF／4.50 m | +16.875 | −7.5 | −100 | `[1.5,0,0]` | 390.5 |

半荷載使用獨立 `station-half-control.hkstruct.json`，保留 QA-UDL 再加入 QA-HALF。後者 `gammaG=gammaGMin=0.5`，`axialScale=−1`。操作順序為 UDL 左／右、HALF 左／右，再返回 UDL；返回後須恢復原期望值，station revision 亦須反映更新。

Sampling contract 為 60 subdivisions，含左支座列。宣告的 `pointLoadPosM=3` 即使點荷載為零，仍保留兩列中點 break rows。因此 1.50 m 為 `#16 / sample`，4.50 m 為 `#48 / sample`。不能只按 x 或畫面四捨五入數字認定 identity。

Raw action 允差為 `0.0001`。可見兩位小數允差為 `0.005000001`，半荷載 M 顯示應為 `16.88`，不是 `16.89`。World 允差為 `0.0001 m`。這些允差只比較量測值，不移動工程 PASS／FAIL 門檻。

`station-migration-expected.json` 保存 v2 的上述允差與四個期望截面。保留的舊 `station-expected.json` 仍帶有歷史 `toleranceDisplayed=0.051` 欄位；新版 action 判定實際使用 helper 的 `DISPLAY_TOL`，不能用該歷史欄位放寬新版判據。

選擇 Envelope 時，三個 action 必須標示 `independent envelope`。該步只驗標示，不把各自包絡的 M／V／N 當作同一荷載工況的同時內力。

## 原生 PDF 的唯一段落規則

先設定 print media 並觸發 `beforeprint`。讀取 `beam-print-station` 的 DOM、完整 station ID 與 x，再使用 Chromium 原生 `page.pdf(format='A4', print_background=True)`。保存 PDF，並以 `pdftotext -layout` 及 `-bbox-layout` 保存文字和座標證據。完成後在 `finally` 還原 screen media 及觸發 `afterprint`。

PDF 標題只接受下列兩種格式，identity 必須完全相同：

```text
Same section / 同一截面 · QA-UDL · #16 / sample · x=1.50 m
Same section · QA-UDL · #16 / sample · x=1.50 m
```

第一種是舊版雙語標題，第二種是新版精簡標題。`section_header_matches()` 先用已知 case、index、side 與兩位小數 x 組出允許集合，再核對 print DOM 標題。PDF 只從以 `Same section` 開頭的行開始識別，最多合併三行以容納原生換行；只折疊空白，不刪除 case／index／side／x，也不模糊搜尋。

匹配數必須剛好是一。零個或重複標題都不供給 action 證據。只讀唯一標題後第一條非空行，且整行必須符合 `M=… · V=… · N=…`。不得跳到其他段落、全域 KPI、工程步驟或包絡值補足數字。

每個 action 使用 anchored full-field parser。M 接受 `kN·m`、`kNm`、`kN × m` 或 `kN*m`；V／N 只接受 `kN`。允許 signed decimal，統一 Unicode 正負號，N 可帶 `(+C/−T)`。拒絕 `kN/m`、`kN/m²`、彎矩缺少長度、方括號、前後多餘文字及 NaN。PDF 可見值須與畫面 raw action 在顯示允差內相同。

[PDF 標題中間 blocker](intermediate/pdf-heading-blocker.json)記錄 QA `6498fde…` 對修正產品的 baseline：build 與 HTTP 成功，但 UNITS 失敗，三個 PDF 的 `headerMatches` 均為零。當時 matcher 只認 `Same section /`，產品輸出精簡標題；mutants 及 restorations 都未執行。最終 QA `bb3a83f…` 修正為上述兩種完整 identity 格式，保留唯一性要求。該 blocker 是中間 QA 格式相容問題，不能算五故障已檢出。

## 真 3D ray 與拖動案例

Spatial 測試從每張 SVG 先移到 4.50 m，再指向 1.52 m。必須 snap 至已求解的 1.50 m，並量到 `[-1.5,0,0]` 的真實 cut world position。每一步均核對 station identity，以及 BMD／SFD／AFD 三張 SVG 的單一游標。

Reverse 從 SVG 的 1.50 m 起步。由 scene telemetry 取得 4.50 m 的 client 投影，核對投影 world target 為 `[1.5,0,0.5]`。只 hover canvas 時，station 不變。隨後用真正 mouse click 點擊該位置，必須在產品 pointer handler 的 ray intersection 命中 `beam-analytical-picking-envelope`。

Hit evidence 必須有 `source=canvas`、正 distance 及三維 point。點擊後 station 要變為 QA-UDL 的 4.50 m，並同步內力、真 cut 位置及三張 SVG。單有 selection event 或標籤改變並不足以通過。

再點 canvas 左上角的 miss 位置，等待真 pointerup；不得產生 canvas selection，station 及 scene 保持 4.50 m。拖動從投影目標出發，移動 65 px／25 px，再返回起點才鬆開。累積 travel 超過 5 px 必須視作拖動，即使終點回到起點亦不得選截面；gesture evidence 須有 `selected=false`。

最後真正點擊 SVG 返回 1.50 m，核對 action、scene 與三張游標恢復。測站 helper 以 DOM／scene identity 或產品事件等待，不用固定 browser sleep 代替 state 完成。

## 從乾淨 checkout 重跑完整矩陣

以下為 Bash 範例。先填入可取得上述 commits 的 QA／產品 Git repository URL，以及含 `mutation-tools/` 的審核證據包位置。所有寫入集中在新建 `d5-replay/`，不覆寫舊證據。Node/npm、Python venv、Chromium、Playwright Linux WebKit 及 Poppler 是先決條件。

```bash
set -euo pipefail
export PYTHONDONTWRITEBYTECODE=1
: "${QA_URL:?填入 QA repository URL}"
: "${PRODUCT_URL:?填入產品 repository URL}"
: "${EVIDENCE_PACK:?填入本審核證據包 d5-station-v2 目錄}"
EVIDENCE_PACK="$(cd "$EVIDENCE_PACK" && pwd)"
QA_SHA=bb3a83f87818ca054ea125ddb1aef0680edc011e
PRODUCT_SHA=9c3397f57746a60a3f9fbbdbc4af29b6cb029e3b
RELEASE_SHA=feaca59b2ebf4692f223f446b721a80baf58b581

mkdir d5-replay
cd d5-replay
ROOT="$PWD"
git clone --no-checkout "$QA_URL" qa
git -C qa checkout --detach "$QA_SHA"
git clone --no-checkout "$PRODUCT_URL" product
git -C product checkout --detach "$PRODUCT_SHA"
test "$(git -C qa rev-parse HEAD)" = "$QA_SHA"
test "$(git -C product rev-parse HEAD)" = "$PRODUCT_SHA"
test -z "$(git -C qa status --porcelain)"
test -z "$(git -C product status --porcelain)"

python3 -m venv .venv
. .venv/bin/activate
python -m pip install playwright==1.64.1 Pillow
python -m playwright install --with-deps webkit
# D5_CHROMIUM 指向已安裝的 Chromium；亦須有 pdftotext。
export D5_CHROMIUM="$(command -v chromium)"
command -v pdftotext

# dependency cache 留在產品 checkout 外；每個產品版本使用自己的 lock。
mkdir deps-product
cp product/package.json product/package-lock.json deps-product/
(cd deps-product && npm ci --no-audit --no-fund)

python -m unittest discover \
  -s qa/skills/hkstructviz-element-layout/scripts \
  -p test_d5_station_checks.py -v

mkdir evidence
set +e
python qa/skills/hkstructviz-element-layout/scripts/run_d5_browser_qa.py \
  --qa qa --product product --product-sha "$PRODUCT_SHA" \
  --node-modules deps-product/node_modules \
  --out evidence/full-corrected --port 4295 \
  > evidence/full-corrected.log 2>&1
FULL_RC=$?
set -e
printf '完整矩陣 exit=%s\n' "$FULL_RC"
```

若要以相同最終 QA 再跑正式版，另建 detached checkout 與 lock 對應的 dependency cache，不更改前一次產品目錄：

```bash
git -C product worktree add --detach ../release "$RELEASE_SHA"
mkdir deps-release
cp release/package.json release/package-lock.json deps-release/
(cd deps-release && npm ci --no-audit --no-fund)
set +e
python qa/skills/hkstructviz-element-layout/scripts/run_d5_browser_qa.py \
  --qa qa --product release --product-sha "$RELEASE_SHA" \
  --node-modules deps-release/node_modules \
  --out evidence/full-release --port 4296 \
  > evidence/full-release.log 2>&1
RELEASE_RC=$?
set -e
printf '正式版對照 exit=%s\n' "$RELEASE_RC"
```

完整 runner 會 `git archive` 指定產品 commit 到臨時目錄，以 `VITE_GIT_SHA` build；不在 QA tree build。Preview 使用 loopback、strict port、owned process group。Target 必須比對 SHA-tagged fingerprint 與 build 的 exact index bytes。退出時只停止它自己啟動的 preview。

每個 `--out` 必須是新或空目錄，保留先前結果。核對 `execution.json` 的 candidate SHA、QA SHA、source SHA256、finished time、exit code、exceptions 與 serverStopped。對照 `matrix-frozen.json`、`d1-results.json` 和 `additional-results.json`，再核對 `evidence-sha256.json`。CLI exit 0 只表示自動化列及 D1 達到 runner 條件，實體 iPhone 項仍是 `MANUAL_REQUIRED`。

## 隔離五故障工具與重跑

先把證據包的三個工具複製到新 harness 工作目錄。工具不是改寫版 assertion：adapter 直接載入固定 QA 的 `QA.focused()`，並從同一 `main()` AST 擷取原 fixture setup 區段。完整矩陣及每個 mutant 都使用相同 `station()`。

```bash
# 承接上節的 d5-replay 根目錄、venv 及固定 SHA。
mkdir harness
cp "$EVIDENCE_PACK"/mutation-tools/run_d5_mutations.py harness/
cp "$EVIDENCE_PACK"/mutation-tools/invoke_focused_no_git.py harness/
cp "$EVIDENCE_PACK"/mutation-tools/test_mutation_harness.py harness/
sha256sum harness/*.py > evidence/mutation-tools-sha256.txt

# 先檢查全部五個 real-source patch anchor，避免 optional check 被 skip。
(cd harness && D5_TEST_PRODUCT="$ROOT/product" \
  python -m unittest -v test_mutation_harness.py) \
  > evidence/mutation-tool-unit.log 2>&1

set +e
python harness/run_d5_mutations.py \
  --product product --sha "$PRODUCT_SHA" \
  --qa qa --qa-sha "$QA_SHA" \
  --node-modules deps-product/node_modules \
  --out harness/evidence-five-faults \
  --results-file additional-results.json \
  --qa-command '["python","{harness}/invoke_focused_no_git.py","--qa","{qa}","--product","{product}","--sha","{sha}","--base","{url}","--out","{out}"]' \
  > evidence/mutations.log 2>&1
MUTATION_RC=$?
set -e
printf '隔離五故障 exit=%s\n' "$MUTATION_RC"
```

工具本身不執行 Git。`--sha`／`--qa-sha` 是 caller 宣告，故前段 clean checkout 與 `rev-parse` 核對不可省略。工具再以 SHA256 固定產品／QA 內容，忽略 `.git`、dependency cache、dist 及 Python cache。

`--out` 必須是 harness 目錄下尚未存在的新目錄。每個 run 都由同一固定 product seed 重建隔離副本，只注入單一故障。每個 patch anchor 必須恰好匹配一次。所有 source／build／preview／QA 證據都留在該 harness 工作目錄。

| 故障 | 注入內容 | 必須失敗的 ID | 直接因果證據 |
| --- | --- | --- | --- |
| `cut-offset` | 真 cut world X 加 0.01 m，標籤不變 | `D5-STATION-3D` | 同一 station 下量到 world X 比期望多 0.01 m，Y／Z 不變。 |
| `signed-shear` | raw 及可見 V 同時反號 | `D5-STATION-VALUES` | 所有控制樣本 case／x 正確，raw／visible V 均為期望值的相反數。 |
| `wrong-unit` | V 可見單位改為 `kN/m`，數值不變 | `D5-STATION-UNITS` | V 數值仍符平衡，完整欄位量綱 parser 拒絕 `kN/m`。 |
| `ray-disabled` | 真 pointer handler 的 ray intersection 強制無 hit | `D5-STATION-REVERSE` | 點擊 4.50 m 投影後仍在 1.50 m，沒有 canvas hit event。 |
| `event-no-select` | 保留 ray hit 與 selection event，移除 state 的 `onSelect` | `D5-STATION-REVERSE` | 真 hit object／distance／point 齊備，但點擊後 station 未變。 |

完整五故障次序為 baseline，然後每一 mutant 各接一次 restored run，共 11 次隔離 build／focused 操作。每次復原均由 seed 重新複製，並比對 pre-mutation content hash。Baseline 失敗即 `BLOCKED_BASELINE`，不執行後續故障；復原失敗即 `BLOCKED_RESTORATION`。

Target assertion FAIL 並不自動算 kill。只有 `verify_cause()` 確認上表的量測差異才記為 `DETECTED_SPECIFIC_CAUSE`。缺少直接 evidence、runtime／console／target 問題、build 或 HTTP 失敗，以及 QA `ERROR` 都不能計入故障檢出數。`TARGET_FAILED_CAUSE_REVIEW_REQUIRED` 須逐項覆核；`SURVIVED` 須改進 QA。

不要以 `--build-only` 或 `--only` 子集宣告五故障通過。前者只記 build／HTTP，後者只跑選定故障。完整驗收須看 `summary.json` 的 `faultsTried=5`、`detectedSpecificCause=5`、五次 restored 結果及來源未改變證據。工具的 rule／integration level 仍是 `NOT_EXECUTED`，synthetic 單元測試也不取代產品 E2E。

## 最終 REPORT 的證據交接

既有 `legacy-release/`、`migrated-release/` 與 `intermediate/` 是保留的歷史紀錄。最終完整矩陣及 mutants 必須另存新的證據目錄，不覆寫 blocker。以 exact SHA 與 helper／runner SHA256 區分每次執行，不單靠目錄名稱。

最終 REPORT 應引用完成後的 `execution.json`、D1／新增矩陣結果、PDF bindings、station observations、ray／gesture events，以及 mutation `summary.json` 和各 run 的因果證據。逐項記錄原分母 44、新增分母 117、實體裝置 hold，以及五故障實際嘗試／檢出數。

本文不預填最終 PASS、五故障檢出總數或放行結論。Release return-to-use、具名工程覆核與歷史已發計算書的 incident closure，仍由各自簽署程序處理。
