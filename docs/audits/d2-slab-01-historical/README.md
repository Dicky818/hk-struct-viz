# D2-SLAB-01 歷史樓板計算書覆查準備

全部 30 個 Git 標籤已按實際程式核對。25 個標籤的樓板路徑受影響，範圍為 v0.4.0 至 v0.16.5；v0.16.5 已修正常數，但截面及有效受拉筋模型仍受工程依賴限制（engineering reliance hold）。其餘 5 個標籤尚無樓板模組，列為 unaffected。本次逐標籤缺檔未形成 unknown 個案。

**真實歷史個案重播：0 件。歷史候選母數：待盤點。** 已完成處置為 0 件，進度記作「0／待盤點」，完成率未定。範例、合成測試及既有審計 probe 全部不計入歷史統計。未回覆／未能聯絡的真實個案數亦待盤點。

覆查日期：2026-12-10 HKT。固定基線為 `feaca59b2ebf4692f223f446b721a80baf58b581`，分支為 `docs/d2-slab-01-historical-audit`。本次只新增此文件夾內的文件及獨立初篩工具，不修改 `src/`、保存檔 schema、發布版本或既有算例，也不合併 main、不開 PR、不代為事故結案。

## 五項缺陷及待驗證模型

| 編號 | 實際程式證據及受影響用途 | 覆查重點 |
| --- | --- | --- |
| D1 | `calcTable63Vc` 的 `min(fcu,40)`，由 v0.3.0 材料檔引入；樓板自 v0.4.0 使用。v0.16.5 改為 cap 80。 | Table 6.3 Note 3 上限為 80 MPa。fcu > 40 時舊 helper 的抗剪強度偏低；單靠此保守偏差不能排除其他缺陷。[1] |
| D2 | 舊 helper 用 `hasShearLinks ? 0.67 : 1.0`；樓板各共用呼叫實傳 `false`。v0.16.5 改為 `hasShearLinks ? 1.0 : 0.67`，預設亦由 true 改為 false。 | 無抗剪筋（no links）深度因子下限應為 0.67。1.0 只供符合最低箍筋要求的構件。有效深度 d > 400 mm 時舊無箍筋分支高估抗剪強度；反轉 linked 分支雖存在，所追蹤樓板呼叫沒有傳 true。[1] |
| D3 | 雙向線剪力用 `max(vsx,vsy)`，配 `strips[0]`（首先 push X-positive strip）及 `dxMm`，缺 strip 時 fallback `500 mm²/m`。 | 控制方向、支承受拉面及該截面的實配筋（effective provided tension steel）沒有逐向配對。500 是人造退路，不是原件的配筋證據。常數修正未處理此問題。flat-slab／waffle 的 generic line shear 同樣仍用首 strip + dx。 |
| D4 | 密肋／井字板（ribbed/waffle slab）用 `round(waffleBarsPerRib) × barArea(barDiaX)` 作底筋，配 `bw × dxMm` 評估實心頭外緣 rib shear。 | 必須核對該支承／實心頭外緣剪力截面的實際受拉面、方向、底筋或頂筋、延伸及錨固。此為未驗證模型；不是聲稱每一宗底筋剪力評估都必然錯誤。one-way waffle 同樣受影響；two-way waffle 另有柱周沖切。 |
| D5 | 無梁樓蓋托板外緣（flat-slab drop-edge）使用 `AsTopPerM × 0.75`，並用 `dSlabAvgMm = 0.5(dxMm+dyMm)`；柱周沖切另用柱處深度與頂筋。 | 托板外緣實配頂筋、0.75 假設、頂筋所在層與平均有效深度、托板外圍截面均須獨立核對。平均底部 dx/dy 不能直接證明外緣頂筋沖切深度。 |

Table 6.3 的主來源為 BD Concrete CoP 2013（2020 Edition），printed p.49／PDF p.63，Note 2–3。[1] 同頁 Cl.6.1.2.5(c) 的 As 是越過檢核截面至少 d 的縱向受拉筋，支承另受截斷及錨固要求約束。D3–D5 的有效筋及截面尚待獨立工程證明。

D1 的偏低強度與 D2 的偏高深度因子可能同時作用；淨影響須逐案計算。`h > 400 mm` 是初篩門檻，正式覆核必須用有效深度 d；托板增加的柱處深度亦要另查。整體 WARN 仍可能含局部錯誤 PASS、零所需沖切筋或不可靠的建議筋量。

## 實際演變及版本證據

`tag-source-evidence.json` 保存每個標籤的完整 commit SHA、兩份檔案 Git blob SHA、存在狀態及帶行號關鍵程式。矩陣的縮短 SHA 可從該檔還原。按 `git tag --sort=v:refname` 排列，沒有按版本年齡猜測；亦核對 `git ls-remote --tags origin` 的非 peeled 標籤數為 30，與本地集合相同。

五個早期標籤不只缺 `slabSolver.ts`；`git ls-tree -r --name-only TAG src` 亦沒有任何 slab 模組路徑。v0.1.0 至 v0.2.0 同時沒有 `hkcpMaterials.ts`，屬尚未引入的檔案，不是已有樓板但來源缺失，因此按證據列 unaffected。v0.3.0／v0.3.1 材料 helper 已有 D1/D2，樓板模組尚未存在；此排除只限歷史樓板範圍。

v0.4.0 已同時包含 D1–D5；v0.4.1／v0.5.0 的兩份 blob 完全相同。v0.5.1 至 v0.5.5 的樓板 blob 改變，但五項分支仍在；v0.5.6／v0.6.0 的樓板再次改變，仍未解決本事故分支。

v0.6.1 普通單向實心板（ordinary one-way solid slab）開始以支承 strip 的實配受拉筋及深度進入獨立 `slabShear.ts`，`solidSlabShear.vcMPa` 令 nullish shared fallback 不執行。材料 helper 僅新增 deprecated 警告，cap40 與反轉 floor 的算式沒有修正。v0.4.0 至 v0.6.0 的普通單向實心板則仍用共用 helper；不能拿新版本的單向排除倒套舊版本。

v0.6.1 至 v0.11.1 的兩份 blob 相同。v0.12.0 至 v0.14.0、v0.15.0／v0.15.1、v0.16.0 各有不同樓板 blob；逐份核對仍保留相同 max X/Y + X-first、bottom-rib 及 drop-edge 0.75／dSlabAvgMm 模型。v0.15.0 引入 transfer-slab；其專用 engine 在共用 helper 呼叫前返回，與此 shared-symbol 缺陷分開核對。

v0.16.5 的材料 blob 改為 cap80、正確 no-links floor0.67，並於 fcu ≤ 25 使用基本表值。樓板新增 `isSlabShearRelianceHeld`，D3–D5 模型仍在，持續禁止工程依賴。版本列 affected 表示版本具有這些已知受影響／未驗證路徑；個案是否曾執行該路徑要以原件判定。

### 完整版本暴露矩陣

| Tag | Commit | Slab blob | Materials blob | cap／no-links floor | 普通單向路由 | 版本分類／具體暴露 |
| --- | --- | --- | --- | --- | --- | --- |
| v0.1.0 | `7890d0a9c715` | 尚未引入 | 尚未引入 | 未有樓板呼叫 | 尚無樓板 | unaffected — 尚無樓板模組 |
| v0.1.1 | `6ceb8d9cdd29` | 尚未引入 | 尚未引入 | 未有樓板呼叫 | 尚無樓板 | unaffected — 尚無樓板模組 |
| v0.2.0 | `739777168513` | 尚未引入 | 尚未引入 | 未有樓板呼叫 | 尚無樓板 | unaffected — 尚無樓板模組 |
| v0.3.0 | `94e52a1e3881` | 尚未引入 | `482e2598ef86` | 未有樓板呼叫 | 尚無樓板 | unaffected — 尚無樓板模組（材料有舊 helper 亦未供樓板使用） |
| v0.3.1 | `b3fe068a6516` | 尚未引入 | `482e2598ef86` | 未有樓板呼叫 | 尚無樓板 | unaffected — 尚無樓板模組（材料有舊 helper 亦未供樓板使用） |
| v0.4.0 | `8d79ee202e95` | `6fd78e70a73b` | `482e2598ef86` | 40／1.0（D1/D2） | 共用 helper（亦受 D1/D2） | affected — D1, D2, D3, D4, D5；雙向／平板／密肋及托板分支 |
| v0.4.1 | `6257e7dd2d50` | `6fd78e70a73b` | `482e2598ef86` | 40／1.0（D1/D2） | 共用 helper（亦受 D1/D2） | affected — D1, D2, D3, D4, D5；雙向／平板／密肋及托板分支 |
| v0.5.0 | `c0d23c04715e` | `6fd78e70a73b` | `482e2598ef86` | 40／1.0（D1/D2） | 共用 helper（亦受 D1/D2） | affected — D1, D2, D3, D4, D5；雙向／平板／密肋及托板分支 |
| v0.5.1 | `786d2eb6e22f` | `c30073c8f60f` | `482e2598ef86` | 40／1.0（D1/D2） | 共用 helper（亦受 D1/D2） | affected — D1, D2, D3, D4, D5；雙向／平板／密肋及托板分支 |
| v0.5.2 | `fc2b56d7ddfe` | `c30073c8f60f` | `482e2598ef86` | 40／1.0（D1/D2） | 共用 helper（亦受 D1/D2） | affected — D1, D2, D3, D4, D5；雙向／平板／密肋及托板分支 |
| v0.5.3 | `e2ce712d95a7` | `c30073c8f60f` | `482e2598ef86` | 40／1.0（D1/D2） | 共用 helper（亦受 D1/D2） | affected — D1, D2, D3, D4, D5；雙向／平板／密肋及托板分支 |
| v0.5.4 | `ccff67f86472` | `c30073c8f60f` | `482e2598ef86` | 40／1.0（D1/D2） | 共用 helper（亦受 D1/D2） | affected — D1, D2, D3, D4, D5；雙向／平板／密肋及托板分支 |
| v0.5.5 | `fce9cb20fe84` | `c30073c8f60f` | `482e2598ef86` | 40／1.0（D1/D2） | 共用 helper（亦受 D1/D2） | affected — D1, D2, D3, D4, D5；雙向／平板／密肋及托板分支 |
| v0.5.6 | `55ca6db8c177` | `1a2f13515dc0` | `482e2598ef86` | 40／1.0（D1/D2） | 共用 helper（亦受 D1/D2） | affected — D1, D2, D3, D4, D5；雙向／平板／密肋及托板分支 |
| v0.6.0 | `788fcca9e95a` | `1a2f13515dc0` | `482e2598ef86` | 40／1.0（D1/D2） | 共用 helper（亦受 D1/D2） | affected — D1, D2, D3, D4, D5；雙向／平板／密肋及托板分支 |
| v0.6.1 | `bd967144c706` | `4760c70ec40d` | `9e25accfc427` | 40／1.0（D1/D2） | 獨立 slabShear，排除本共用符號 | affected — D1, D2, D3, D4, D5；雙向／平板／密肋及托板分支 |
| v0.7.0 | `d96af726ae7e` | `4760c70ec40d` | `9e25accfc427` | 40／1.0（D1/D2） | 獨立 slabShear，排除本共用符號 | affected — D1, D2, D3, D4, D5；雙向／平板／密肋及托板分支 |
| v0.8.0 | `d1babb5f2c48` | `4760c70ec40d` | `9e25accfc427` | 40／1.0（D1/D2） | 獨立 slabShear，排除本共用符號 | affected — D1, D2, D3, D4, D5；雙向／平板／密肋及托板分支 |
| v0.8.1 | `2d3e8ac6c469` | `4760c70ec40d` | `9e25accfc427` | 40／1.0（D1/D2） | 獨立 slabShear，排除本共用符號 | affected — D1, D2, D3, D4, D5；雙向／平板／密肋及托板分支 |
| v0.9.0 | `67d8d46d0a42` | `4760c70ec40d` | `9e25accfc427` | 40／1.0（D1/D2） | 獨立 slabShear，排除本共用符號 | affected — D1, D2, D3, D4, D5；雙向／平板／密肋及托板分支 |
| v0.10.0 | `9e1e49d7c366` | `4760c70ec40d` | `9e25accfc427` | 40／1.0（D1/D2） | 獨立 slabShear，排除本共用符號 | affected — D1, D2, D3, D4, D5；雙向／平板／密肋及托板分支 |
| v0.11.0 | `28debde52d67` | `4760c70ec40d` | `9e25accfc427` | 40／1.0（D1/D2） | 獨立 slabShear，排除本共用符號 | affected — D1, D2, D3, D4, D5；雙向／平板／密肋及托板分支 |
| v0.11.1 | `cc621908a056` | `4760c70ec40d` | `9e25accfc427` | 40／1.0（D1/D2） | 獨立 slabShear，排除本共用符號 | affected — D1, D2, D3, D4, D5；雙向／平板／密肋及托板分支 |
| v0.12.0 | `7d6f50e31798` | `5394abb9b5b0` | `9e25accfc427` | 40／1.0（D1/D2） | 獨立 slabShear，排除本共用符號 | affected — D1, D2, D3, D4, D5；雙向／平板／密肋及托板分支 |
| v0.13.0 | `8602e01875bb` | `5394abb9b5b0` | `9e25accfc427` | 40／1.0（D1/D2） | 獨立 slabShear，排除本共用符號 | affected — D1, D2, D3, D4, D5；雙向／平板／密肋及托板分支 |
| v0.14.0 | `bb10e3344a86` | `5394abb9b5b0` | `9e25accfc427` | 40／1.0（D1/D2） | 獨立 slabShear，排除本共用符號 | affected — D1, D2, D3, D4, D5；雙向／平板／密肋及托板分支 |
| v0.15.0 | `bb89b1f20fa5` | `75be3531cbb3` | `9e25accfc427` | 40／1.0（D1/D2） | 獨立 slabShear，排除本共用符號 | affected — D1, D2, D3, D4, D5；雙向／平板／密肋及托板分支 |
| v0.15.1 | `7377333ac3e3` | `75be3531cbb3` | `9e25accfc427` | 40／1.0（D1/D2） | 獨立 slabShear，排除本共用符號 | affected — D1, D2, D3, D4, D5；雙向／平板／密肋及托板分支 |
| v0.16.0 | `5efa71b9a3e9` | `5557bcc7f34e` | `9e25accfc427` | 40／1.0（D1/D2） | 獨立 slabShear，排除本共用符號 | affected — D1, D2, D3, D4, D5；雙向／平板／密肋及托板分支 |
| v0.16.5 | `feaca59b2ebf` | `0d351882cfb8` | `e1ef9a23976f` | 80／0.67（已修正） | 獨立 slabShear，排除本共用符號 | affected — D3, D4, D5；D3–D5 hold 持續 |

## 四類逐案處置

| 唯一處置分類 | 工程判準及必需證據 |
| --- | --- |
| `excluded by evidence`（以證據排除） | 原發計算書、原輸入及 build identity 證明該個案未經受影響路徑，或逐截面證明相關缺陷不適用。記錄排除理由及獨立覆核簽署。日期較早、整體 WARN、fcu ≤40 或 h ≤400 都不足以自動排除 D3–D5。 |
| `affected, no change to engineering decision`（受影響、工程決定不變） | 已完成獨立重算，比較所有相關局部與總體判定、需求／抗力、所需及實配抗剪筋、建議筋量、列印內容及工程措施，證實原工程決定維持。由獨立覆核人簽署；數字相近不算完成。 |
| `affected, action required`（受影響、須採取行動） | 獨立覆核顯示判定、設計決策、所需抗剪筋或工程措施改變。工程負責人記錄停用、通知計算書收件人、更正文件、現場核實或補救措施，訂立負責人及 HKT 限期。完成後仍需相應批准。 |
| `unresolved`（未解決） | 缺原件、版本、必需輸入、有效筋／錨固或獨立簽署，尚未重播，或未能聯絡／未回覆。登記負責人、下一步及 HKT 限期；不得自動關閉。 |

版本暴露的 `affected/unaffected/unknown` 與上述四類個案處置是兩個不同欄位層級。tag 證據為 unknown 的原因須記錄，取得原 build 後重查；目前 30 個 tag 沒有此種缺檔 unknown。舊個案原用版本不明仍列 unresolved。

登記冊有指定 14 欄，另有 30 個空白待填列。唯一示範行的個案編號為「範例格式-非真實個案」，不計入統計。負責人、限期及獨立覆核人目前待委任，沒有虛構姓名或簽署。原發日期必須來自原發計算書；JSON `exportedAt` 只是匯出日期。

## 軟體修正發布與歷史事故結案

軟體修正發布（software correction release）須固定 release tag／commit／build，由規則、整合及 browser save/reopen/print 證據驗證，再由獨立工程覆核人與發布負責人批准恢復使用。v0.16.5 的常數修正與 hold 是軟體控制措施；本文件沒有新增任何恢復使用批准。

歷史事故結案（historical incident closure）須先盤點實際已發計算書與使用人群，保留原件及來源身份，逐案重播並分到四類之一。涉及 action required 的通知、更正、現場核實或補救行動必須完成。所有 unresolved／未能聯絡個案須仍明示，由事故負責人與獨立工程覆核人決定結案門檻並分別簽署。本次不作結案批准。

工程負責人、獨立覆核人、QA 負責人、軟體發布負責人及事故負責人均待正式委任。產品修正作者不能作唯一獨立覆核簽署人。若個案有可信的錯誤 PASS 或低估所需筋量，應由負責工程師立即暫停依賴該計算路徑，並評估已發計算書的處置。

## 初篩腳本操作

```bash
node docs/audits/d2-slab-01-historical/recheck_historical_slabs.mjs \
  /absolute/path/to/historical-files \
  /absolute/path/to/screening-output
```

Node.js 18 或以上，無外部 npm 依賴。腳本遞迴讀取 `.hkstruct.json`，逐檔保留相對路徑及 SHA-256，不跟隨 symlink、不修改任何原檔、不呼叫產品 solver、不填入預設筋量。輸出為 `historical-slab-screening.json` 與 UTF-8 BOM 的 `historical-slab-screening.csv`；省略輸出資料夾時用輸入資料夾的 `d2-slab-screening/`。CSV 防止檔名／文字被當成 spreadsheet formula；JSON 保留原值。

舊版原生格式 `{app,version,exportedAt,element,inputs}` 及帶已知 schemaVersion 的格式可初篩；無版本或只有 raw inputs 的檔保留已能辨識的風險，但列 unresolved。腳本檢查原歷史 SlabInputs 的 45 個必需欄位；即使某功能關閉，缺欄位亦不以現版 preset 靜默補入。現版 optional 欄位如 `slabShearAnchorageConfirmed` 缺失不觸發 schema 錯誤，但實際延伸／錨固仍須工程師核實。未知 schema／未知版本、null、字串代替數字、無效 enum、非正有效深度、JSON 解析錯誤均 fail-closed。

two-way／flat-slab／waffle 必列候選，另標記 h >400、fcu >40、托板、井字／密肋、開孔、柱帽及 X/Y 配筋不一致。早期普通單向板亦列候選。v0.16.5 的三類 held 板型仍列候選。transfer-slab 及 project container 列 unresolved，需工程師核對專用路由及項目盤點；不把獨立同名 helper 誤當共用符號。

| 初篩狀態 | 與工程處置關係 |
| --- | --- |
| `candidate` | 有高風險觸發條件；初始處置仍為 `unresolved`，等候逐案覆核。 |
| `unresolved` | 檔案／欄位／版本／資料夾有問題，或無檔案可盤點；禁止自動判安全。 |
| `screened_no_trigger` | 沒有初篩觸發條件；初始處置仍為 `unresolved`。不構成已發計算書排除。 |
| `excluded_by_evidence` | 僅在格式／metadata 可識別，且明確非樓板 element、無樓板輸入信號時作 D2 樓板檔案範圍排除。這不是其他構件的工程批准；真實個案處置仍須覆核簽署。 |

成功完成初篩的退出碼為 0，包含 unresolved 檔案。退出碼 0 只表示處理成功，並非工程 PASS。CLI 用法錯誤、輸入目錄不存在或輸出失敗用退出碼 2。空資料夾成功輸出一項 unresolved，母數仍未知。

正式逐案覆查由工程師保留原版本及原判定，核對原發計算書／簽署／受拉筋圖，獨立重建荷載、X/Y 或支承控制截面及有效深度。逐項比較 local/global verdict、v/vc、沖切圈數、所需及實配筋量，以及更正後的輸出／列印。應加入 C40／C80、d 在400兩側及原始數值等號附近、托板外緣、one-/two-way waffle、雙向不等筋及 missing-input 個案；不得以重新儲存舊 JSON 或更改預期值代替證據。

## 實測與可重現檔案

```bash
python3 docs/audits/d2-slab-01-historical/build_historical_register.py
python3 docs/audits/d2-slab-01-historical/test_recheck_historical_slabs.py
node --check docs/audits/d2-slab-01-historical/recheck_historical_slabs.mjs
```

`build_historical_register.py` 用 openpyxl 生成 CSV／XLSX；已驗證 14 欄、1 個非真實範例及30空白列，凍結、篩選、色帶、四類處置下拉、換行及 HKT 格式。XLSX 已填入真實行時，產生器拒絕覆寫。

`test_recheck_historical_slabs.py` 複製既有 `docs/audits/remediation-w2/sources/D2-SLAB-01-results.json` 的4份審計 probe inputs，包成合成舊保存檔，加入其他合成與缺欄位測試。舊 probe 的 SHA 與合成 wrapper 宣告版本不是原發計算書身份；它們只用來驗證初篩行為。

實測掃描71檔，退出碼0。結果為 candidate 11、unresolved 58、excluded_by_evidence 1、screened_no_trigger 1。45個必需欄位逐一刪除均 unresolved。另已測材料／筋徑／裂縫無效值、巢狀目錄、400mm／C40門檻、v0.16.5仍為候選、空資料夾 unresolved，以及不存在輸入目錄退出碼2。JSON／CSV行數一致。摘要與來源／腳本 hashes 保存於 `recheck-test-results.json`。

合成輸入的 TemporaryDirectory 在 `/tmp` 自動清理。實測輸出保留於 `/tmp/d2-slab-01-historical-test-results/` 供核對，不加入 repo：`historical-slab-screening.json` 及 `historical-slab-screening.csv`。全部測試重播的真實歷史個案仍為0件。

## 參考證據

- [逐標籤來源身份及行號](tag-source-evidence.json)
- [既有 D2 影響追蹤](../remediation-w2/sources/slab-impact.md)
- [已保存 BD Table 6.3 原文](../remediation-w2/sources/table63-pdf63.txt)
- [CSV 空白登記冊](historical-slab-register.csv) ／ [XLSX 空白登記冊](historical-slab-register.xlsx)
- [獨立初篩腳本](recheck_historical_slabs.mjs) ／ [實測摘要](recheck-test-results.json)

[1]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=63 "BD Code of Practice for Structural Use of Concrete 2013, 2020 Edition — Table 6.3 printed p.49 / PDF p.63"
