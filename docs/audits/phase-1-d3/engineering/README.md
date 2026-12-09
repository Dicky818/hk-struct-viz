# D3 工程驗收包｜三票已封存草稿，人工覆核未放行

三份工程票及九個 synthetic WebApp JSON 已完成，**draft only／人工具名覆核0/3票**。每票簽核欄均為0/3 human。指定案例的匯入與數值對照615/615吻合獨立封存預期；額外PF缺欄診斷重現預設補值後的PASS，runner保留退出碼1。D3正式出場要求「3/3票已凍結並具名覆核」，本包未達該要求，只供D4／D5準備。

## 三份票及有用證據

| 文件 | 工程疑點及已做範圍 |
|---|---|
| [D3-TB驗收票](TB-ENV-ticket.md) | AB／BA同工況承壓、只停用LC-B、局部／整體分開 |
| [D3-TP驗收票](TP08-ticket.md) | 單孔shape／形心射線、扣減與總周長、TP04重疊NOT_ASSESSED |
| [D3-PF驗收票](PF1-ticket.md) | 完整pad-footing匯入、SLS承壓／ULS結構、null封鎖及還原 |
| [九個可載入JSON](fixtures/) | 各票連到實際檔案並列SHA-256；全部有synthetic標記 |
| [expected.json](expected.json)及[expectation-seal.json](expectation-seal.json) | solver前封存預期、允差、輸入／來源／摘要哈希 |
| [獨立封存腳本](freeze-independent.py)及[獨立重算入口](verify-independent.py) | 不import產品，不以solver答案造expected；原封存檔不覆寫 |
| [solver重播入口](replay-solver.ts) | 真實router→store→原solver；逐欄差值、恢復比較、缺欄診斷 |
| [原始對照JSON](solver-comparison.json)及[執行log](replay-execution.log) | 615項明細與raw engineering payload；退出1有指定原因 |
| [D2進場重播](d2-entry-replay.json) | 新／舊各7案例、46預期欄位；D1凍結位元組及哈希一致 |
| [獨立重算結果](independent-recheck.json) | 9/9fixture及expected byte-identical，非人工覆核 |
| [獨立工程座標圖](TP08-TP04-geometry.svg)及[圖源](draw-geometry.py) | frozen座標equal-scale重畫；沒有browser或產品SVG |
| [repo驗收範本](../../../../skills/rc-element-refinement/templates/refinement-ticket.md) | 新增封存、完整匯入、雙頁碼、範圍／差異及具名簽核欄 |

完整solver輸出只保留構件工程payload與相關steps，不保存大型內力station arrays。沒有臨時repo副本、build、瀏覽器PDF、重刊第三方原文或安裝技能副本。

## 實際版本及先後次序

實際Git HEAD：`e657cf9bc1bba714058313c9f5b15bc4f438aa3e`。D2 commit：`976d9cc43f987ce139d0b2a602d8bd026c7c6341`。產品基線v0.16.0：`5efa71b9a3e90575374740369bba9a6964091b3f`。

本次讀取的`src/engine`、`src/types`、`src/store`、`src/utils`與D2及產品基線均Git diff 0 bytes。source-tree SHA-256：`12ce8bf1f4a75e2bafab7b3a52a51c5be58874831131d81883e7625f71be3a6c`。摘要定義為按路徑排序的`sha256 + two spaces + relative path + newline`字串再SHA-256；排除`__tests__`，涵蓋上述目錄的.ts／.tsx。完整檔案哈希清單已封存，首次solver執行前後均核對。

2026-12-09 **15:53:10 HKT**完成獨立封存，**15:54:16.197 HKT**開始solver對照，完成時間見原始JSON。expected SHA-256為`35dd38b638448dd9306a3e8e76fdfeb064049ce423f666329bffccc9524f4669`；預期摘要SHA-256為`80aeec18d079049923d054342f8c3b9b501a728e0c11fc0965e1782e1b68d0d2`。摘要規範化：UTF-8、Python json.dumps、sort_keys=True、ensure_ascii=False、separators=(',', ':')，不加trailing newline。

先確認D2入口新／舊7/7案例、46/46預期欄位與D1凍結一致，再產生D3獨立預期。沒有用舊C60／C80 v_c值作新工程標準。封存腳本拒絕覆寫expected；後來的重算在本證據目錄下用臨時子目錄產生同一內容，核對完刪除。沒有修改預期使solver通過。

## 指定案例的實際分母

| 票 | 匯入／數值／狀態斷言 | 實測結果 |
|---|---:|---|
| TB：AB64、BA65、disabled59 | 188/188 | 承壓LC-B／24.938271604938272 MPa／FAIL；disabled回LC-A／7.506172839506172 MPa／局部PASS／整體NOT_ASSESSED |
| TP：opening66、off67、overlap65 | 198/198 | deduct1651.3333333333337 mm；off0；gross29724 mm不變；TP04兩個punching及整體NOT_ASSESSED |
| PF：valid85、null58、restored86 | 229/229 | valid局部PASS；null所有已評估校核BLOCKED；restored整份result完全相同 |
| 指定合計 | 615/615 | 差值均在先封存允差內，離散身份完全吻合 |
| 額外PF缺qa診斷 | 1/1差異重現 | parser補250 kPa，blocked=false、slsBearing=PASS；不是通過項 |

615包括完整fixture欄位、object／集合比較、數值及狀態，不是615條獨立守則驗證。原606項單元測試及20項審計本子任務未重跑；D2既有結果仍由D2記錄承接。原browser44項、D4突變、D5原生A4及實機iPhone均未由本子任務執行。Node匯入成功不代替browser操作鏈。

## 原文定位與未核實資料

讀取並遵循已安裝skill-creator、writing、hk-bd-cop-structural、rc-element-refinement、structural-calculation-audit及structural-qa-benchmark；沒有改已安裝skills。本地exact references包括`cop-concrete-2013.md`、`cop-loads-wind.md`、`ha-rc-manual-2013.md`及repo的[d2-transfer-locators.md](../../../../skills/hk-bd-cop-structural/references/d2-transfer-locators.md)。HA手冊本輪未用作計算或BD原式。

原文核對沿用D2已核實的官方來源與本地PDF。本輪直接讀取指定頁短摘，不作網上「最新版本」查核；採用的具名版本／修訂見三票，其他未提供資料照實標示。

| 原始來源／官方URL | 本地核對檔案SHA-256 | 本輪核對頁 |
|---|---|---|
| [Concrete 2020 Edition](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf) | `2af81851e1db0a7ce9bdd96d6714885d7d6fc408861060aeec247935da1e5664`，本地`/tmp/hk_cop/CoP_SUC2013e.pdf` | PDF61–63／印刷47–49；PDF74／60；PDF89–90／75–76；PDF111／97；PDF150／136 |
| [Concrete 2024-04修訂](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e_amendment202404.pdf) | `19835165b297115767c08c2b57ae4acfbbebdbbec41c0b7501e315640a713e7e`，本地`/tmp/hk_cop/amend202404.pdf` | PDF7–10／印刷-7-至-10-；其餘Cl.6.9定位沿D2 |
| [DIL 2021 Edition](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/DIL2011e.pdf) | `84b8cbdc76b6f3ee6e6adf405701b894db021ae58718ba8c971c47871ce382eb`，本地`/tmp/hk_cop/DIL2011e.pdf` | PDF24／印刷20，RC24.5；pdftotext出現optional-content warning但表值成功抽取 |
| [Foundations 2024 Edition](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/FoundationCode2017.pdf) | `a3c1721c6d95d045ad9d188cd60aac71840fd26f0a8a0044d57485d196ec306d`，本地`/tmp/FoundationCode2017.pdf` | PDF55–57／印刷47–49 |

2022／2023混凝土及2025-09地基修訂的身份／範圍承接D2原文定位；本輪沒有重新逐頁核對完整修訂，亦不聲稱新條文。每張票列具體印刷及one-based PDF頁；修訂PDF另計頁碼。真實GI、實配／錨固、整體模型及相鄰受載區通用重疊公式未提供或未核實，不以skill／註釋捏造證據。

## 差異及跟進

| ID | 實際差異／來源 | 分類及範圍 | 狀態／所需下一步 |
|---|---|---|---|
| D3-PF-IMPORT-01 | 省略soilBearingKPa後`parsePadFootingProject`補250；原solver PASS。期望為不可補岩土證據／BLOCKED | 實測遷移／決策缺陷；`usePadFootingStore.ts:11–21` | open；開發者另案修正parser或明確拒收，再獨立凍結omitted/null/0測例及D4、D5整合覆核 |
| D3-PF-THRESHOLD-01 | `padFootingSolver.ts:669,783,796,819`仍有1e-6門檻padding | 靜態決策差異；PF1本例離界線遠，未測臨界假PASS | open；審計開發者另凍結臨界比率三點與有單位face-stress反例；不可算作本輪突變檢出 |
| D3-TP-EXCEPTION-01 | small-hole branch用`<=`及`dAvg/2`；原文strict `<`及slab depth／2，限單孔鄰柱 | 靜態來源／適用範圍差異；800mm TP08不靠此例外 | open；工程覆核者設相等與鄰柱guard案例，另案檢查總厚度／有效高度，不改本輪expected |
| D3-PROV-01 | composite來源不足逐式定位：TB bearing在修訂PDF9；TP opening在主本89–90；PF4.4.1在57、Table9.1在150、outer stress用Eq6.43／87 | provenance缺口；三票已逐式補定位，產品steps仍未改 | open；D5先用票內exact locator；產品精修另案處理，保留原raw metadata |
| D1同名TB案例 | D1 browser300mm／500kN與D3 test900mm／3200+1000kN不同 | fixture身份差異 | 已分開；D5必須記本輪fixture SHA，不能只憑TB-ENV-AB名稱選舊檔 |

具名負責人及到期日尚未指定。角色建議：工程負責人指定獨立覆核者；開發者處理parser／metadata；審計開發者處理邊界測試；QA負責指定行及保存／重開／列印一致性。現有D2-SLAB-01已知不保守局部PASS的使用限制照常保留，歷史工程個案未在本輪重播。修正發布與歷史事故結案分開。

## 可直接重播的命令

以下命令不改src、git index、commit、tag、main或已安裝skills。shared sandbox其他工作不屬本子任務，勿用整棵樹reset／clean。

```bash
cd /home/ubuntu/hksv-phase1

# D2 entry：新舊7案／46欄位；只印stdout。
python3 docs/audits/phase-1-d2/replay-migration.py

# 重算獨立預期及9份fixture；臨時子目錄在engineering內，完成即刪。
# 不覆寫expected.json／expectation-seal.json；沒有產品import。
PYTHONDONTWRITEBYTECODE=1 python3 docs/audits/phase-1-d3/engineering/verify-independent.py

# 真實import router/store及原solver；前後驗證source及fixture哈希。
# 本版本預期退出1：D3-PF-IMPORT-01仍可重現；指定615項應吻合。
node node_modules/vite-node/vite-node.mjs \
  docs/audits/phase-1-d3/engineering/replay-solver.ts

# 只驗證repo skill；不安裝、不package、不發布。
python3 /home/ubuntu/skills/skill-creator/scripts/quick_validate.py \
  --path /home/ubuntu/hksv-phase1/skills/rc-element-refinement

# 校驗本子任務的最終實用檔案；SHA256SUMS不自我列入。
cd docs/audits/phase-1-d3/engineering
sha256sum -c SHA256SUMS
```

`freeze-independent.py`為首次封存原始入口，已有sealed expected便刻意拒絕覆寫。需要新版本時另開經覆核的證據包，不能刪掉本輪檔案後原地重建。重跑solver會更新`solver-comparison.json`的執行時間，亦會使最終檔案清單哈希改變；先保存本輪證據，再另存新的重播記錄，勿把日期更新當原始證據。

## 出場與簽核

3/3草擬票與9/9fixture已凍結；具名獨立工程覆核0/3票；每票human簽核0/3。repo rc-element-refinement格式驗證通過。`calculationImpact=none`，理由是只記文件及獨立證據，不改產品計算／部署／已發計算書。

工程負責人、獨立覆核者、QA／發布負責人均未具名簽核。未取得同輸入獨立重算、差異處置及相應D4／D5證據前，不把本包當正式工程放行；不改skill預設入口，不發布WebApp，不關閉歷史事故。
