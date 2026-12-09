# HKStructViz 修正執行書：六項工作、驗收與恢復使用條件

第一步是委任獨立工程覆核者，覆核 PR #1 的基腳匯入修正。線上 `v0.16.0` 的舊檔若缺少承壓值，不可採用其承壓 `PASS`。同日維持四條樓板抗剪路徑的使用限制，並把零梁高／零板厚的畫面及列印封鎖交開發處理。PR #2 可獨立審閱，不必等待樓板修正。D6 核心 Skill 切換繼續暫緩。

本次交付只包含執行書，沒有修改產品、重跑產品測試、部署或代簽。本執行書可公開；客戶原始 JSON、GI、已發計算書、身份及帶資料分享 URL 保持私有。GitHub 只收合成測例、去識別化結果及證據索引。

作者：Manus AI｜2026-12-09，香港時間。下文「已測」指既有記錄；文中的操作步驟及工作日是計劃，不是完成記錄。兩個待覆核的既有 PR 仍為 Draft：[PR #1][1]、[PR #2][2]。

## 今日定人及固定版本

工程主管委任工程負責人、獨立工程覆核者、開發、第二位開發覆核者、QA、發布負責人。計算修改的唯一作者不可兼任唯一獨立覆核者。

- main 對照：`5efa71b9a3e90575374740369bba9a6964091b3f`。[3]
- 遷移證據封存：`2ce6a522241947d141c7664c40ef3e959125112f`。[4]
- D3–D5 實測產品：`fb20e044d92899b7af4e8c4acc94c5d4745a411d`。[4]
- PR #1 實測產品：`896c0cd896febac66f8c064d084b0cdf0b862894`；證據頭：`cc21fbbe7b3aec2baf1988dd3b724b864e8d033f`。[5]
- PR #2 Skills 提交：`50f5e3fff08461df164bd87d44853358dbd7a62c`。[6]

每張票附證據清單（manifest）：列出候選的完整 Git SHA、依賴鎖檔、工具版本、輸入算例、事前封存的預期值和驗收矩陣，記錄各檔雜湊及適用守則版本。新候選另建證據目錄，舊結果不搬作新 SHA 的通過數。

## 相對工作日及依賴

以下是分工次序，並非工期承諾。WD1 完成委任、凍結輸入及限制清單。WD2 起，W1、W2、W5 的獨立覆核可平行；W3／W4 開發共用 revision／失效清除契約。W4 有效選站驗收依賴 W3 閘門，兩組設計可先並行。

WD3 起，只把獨立預期已封存的項目交開發。QA 可同時準備一次性 clone、production build 及實機。修正後按 Rule → Integration → E2E 驗證。D3 正式出場後，D4／D5 可平行，但必須綁同一候選；兩者正式 GO 才重排 D6。覆核未到位、實機未到或 SHA 再變，即記主責、原因及新目標日。原排程日期不作自動切換日期。[4]

## W1｜基腳缺欄修正、Geoguides 及舊檔

主責開發／Skills 維護者；QA 驗行為，獨立工程／岩土覆核者驗承壓前提。先分開審閱 PR #1 產品 diff 與 PR #2 資料 diff。PR #1 入口是 `usePadFootingStore.ts`、`padFootingBearingImport.test.ts`；確認 raw／wrapped 匯入及 fresh-page 分享不借示例 250 kPa 或來源。[5]

操作先跑有效→刪 key→null→0→還原，再做缺欄匯出重開、來源空白及分享重開。省略／null／非數字壓力應成 null；有限零／負值保留原值，由 solver 封鎖。PF1 的 qmax=176.925 kPa；250 配本例來源應為 SLS PASS，100 配來源應為 FAIL。失效時指定八行總表為六項 BLOCKED、兩項 NOT_ASSESSED；需求值可保留，可採用承載力及舊 verdict 須清除。[5] [7]

已測 Vitest 649/649，專項43項。瀏覽器 before 21/31、candidate 31/31；畫面14/14、A4 7/7、匯出4/4、分享2/2、runtime／溢出4/4。兩次正式 run 各有57/57檔案雜湊相符。真人工程簽核及真實舊案覆查均為零。[5] [7]

PR #2 已按七本官方 PDF 整理版本、頁碼及適用條件。尚欠的是合併前的獨立覆核：由覆核者逐本開原 PDF，比對引用頁、表格及適用限制，在核對表記錄 7/7 或列出差異。BD 守則、CEDD 良好作業建議與 GEO Publication No. 1/2006 分開標識。地基容許承壓值 `qa` 須有項目岩土依據，不可用 Geoguide 的典型值代填。[6] [8] [9]

交付 diff 覆核、指定行畫面／原生 A4、輸入／分享／輸出 hash，以及 gross／net、地下水及沉降的具名手算。候選若仍借用示例值或把無依據個案判為通過，不准發布。個別舊案缺地勘（GI）或 gross／net 比較基準不一致，則該案繼續停用及追查，不以此代替產品發布審批。PR #1 不處理 W5 的臨界 padding。

## W2｜D2-SLAB-01 四路徑仍暫停依賴

獨立工程覆核者先手算；開發追分支；QA 保留原四 ID。主要入口為 `docs/audits/phase-1-d2/slab-probe.ts`、最終 `d4/D2-SLAB-01-results.json`。`slabSolver.ts` 四呼叫點為379、531、1629、1710，均傳 false。[10] [11]

先核 Table6.3：無箍筋深度因子 floor0.67，具資格最低箍筋才 floor1.0；強度修正 cap80。由同方向、同截面、同工況的 V、u／bv、d、有效 As 獨立算，另核實筋層、延伸與錨固。[12]

- 柱周：`flat-C40-deep` 首圈 v=0.542401 MPa；原 vc=0.561907，參考=0.480995。原局部 PASS／零所需箍筋，參考不符合無箍筋條件。條件式首圈8042.5747 mm²沿用原箍筋公式，未有實配簽核。
- 反向控制：`flat-C80-shallow` 首圈 v=0.999822；原 vc=0.833397，參考=1.050014 MPa。原沖切 WARN，參考首圈無箍筋條件通過。
- 肋：`waffle-C40-deep-one-way` v=0.711709；原 vc=0.740735，參考=0.681736 MPa。原肋 PASS，代入原分類器應 WARN。
- 排除控制：`ordinary-one-way-C80` 原／參考 vc均0.702485 MPa，線剪力 PASS、`usesShared=false`；只有連續模式跑過數值控制。[11]

四例原整體均為 `WARN`。整體警告不能抵銷其中兩個不保守的局部判定。托板外緣沒有數值 fixture，先獨立核普通板深度、周界及0.75頂筋假設。一般線剪力另補 Y 控制／不等配筋及缺板帶 fallback；現有深C40兩例線剪力判定仍 PASS。[10]

交付四路徑手算、逐圈／每肋單位表、有效鋼筋證據、新外緣及方向案例，並對 solver→局部狀態→配筋→3D→A4。新增 cap、floor、鋼筋選擇、門檻四類突變另列分母。沖切等號文字的適用解釋先由工程覆核者定案；未定、缺實配或仍有不保守局部判定即 STOP。原四例完整精度以 JSON 為準。[11] [12]

## W3｜零梁高／零板厚須停止求解及列印結果

開發主責同一 validation／revision 閘門；第二位開發覆核，QA 驗全部入口。先逆查 A4→workspace→solver→store／import。零值不可補成100 mm梁有效深度或600 mm轉換板厚度。[13] [14]

原四 ID 為 `D5-INVALID-{beam,slab}-{screen,print}`。已測畫面 alerts皆空，指定輸出節點梁5、板4；這是 DOM 計數。梁 A4 即使有 INVALID 仍列設計 FAIL，板 A4亦列 FAIL。[13]

提案：有效→零→還原，並逐測省略／null／負值、直接改數、匯入、分享、重開及 solver直接呼叫。無效時 BLOCKED、停止分析、卸載 KPI／3D／SVG／容量及作用結果；保留原輸入供改正。工具列、Ctrl+P及原生 print只出封鎖告示與原輸入。有效但容量不足的控制例仍須真 FAIL。

交付各構件 valid／zero／restored截圖、指定 DOM／PDF區段、輸入與結果 revision、hash及console。原四 ID須4/4，新集合全執行且另報分母。只停用列印掣、只藏畫面、FAIL蓋過無效或結果殘留即 STOP。[13] [15]

## W4｜同一截面、雙向選站及單位

前端開發主責；QA真實操作，獨立覆核者定參考端、站點／跳點側及容差。先批准吸附或插值契約，renderer共用一個 solved sample，身份含 revision、caseId、stationId／side。

原站點 fixture為6 m梁、`QA-UDL`，x=1.50 m：M=+33.75 kN·m、V=+15 kN、N=+100 kN。已測3D標1.49 m但讀數1.50 m；worldX=−1.5是期望映射，未量實際 scene位置。三圖每次彼此同位，但原163.5±0.3 SVG斷言未全過。M／V選定值欠各自單位。`D5-STATION-REVERSE` 是runner寫死False的缺能力記錄，未做3D picking。[13] [16]

提案依次由BMD／SFD／AFD選非跨中站，再由3D真點選另一站，回SVG形成往返；orbit拖動不得誤選。各值緊接 kN·m／kN／kN，原始值不由顯示值重算。另補負號、切工況、幾何變更、跳點左右側、失效清除、儲存重開及同站A4。

交付點選事件和命中日誌、3D 切面實際座標、三圖座標、未取整讀數、截面識別碼及錄影。逐項重驗 `D5-STATION-3D`、`D5-STATION-CURSORS`、`D5-STATION-UNITS`、`D5-STATION-REVERSE`；停用picking／dispatcher的反例須因站未改而失敗。只改標籤、注入store、放寬容差或hard-coded PASS即 STOP。[15] [16]

## W5｜邊界、逐式來源及C60／C80實配

工程負責人定規則，獨立覆核者先封存預期；開發追分支，QA驗指定原因。入口是 D3 `engineering/README.md`、PF1／TP08票及 `d2-transfer-locators.md`。[17] [18]

基腳四容量判定的 `1e-6` 屬靜態發現，尚未實測新臨界假PASS。比率測0.9999995／1／1.0000005；柱面另用有MPa單位的上下界。等號逐條定案；偏心近零、幾何退化等數值用途分開分類，不一律刪除。[18]

小孔現用 `<=min(cx/4,cy/4,dAvg/2)`。提案測299.999／300／300.001 mm，核strict `<`、總厚h與有效深度d，以及單孔鄰柱條件。另測6d距離等號。TP08大孔扣減1651.3333 mm的吻合不覆蓋小孔例外；TP04重疊維持NOT_ASSESSED。[17] [18]

逐式來源分用戶輸入、CoP原式、幾何力學、數值算法。PF Foundations4.4.1是PDF57；Table9.1是PDF150；柱面Eq6.42／外周Eq6.43各綁其周長、PDF87。TP孔洞PDF89–90；TB bearing用2024修訂獨立PDF9。交一式一行代入、雙頁碼、guard、raw metadata與畫面／A4對照，Fig6.15不作重疊算法。[17] [18]

C60／C80保留legacy搬檔值，另建完整實配梁。D2六項只屬條件式分析；C60最低箍筋需求0.361482 mm²/mm，缺實配仍NOT_ASSESSED。C80需求1200 kN超1123.5 kN上限，加箍筋不能解除。主要既存測試入口 `beamAudit061.test.ts` 有C60 UDL、2T6不可行pitch、peak-V與0.5vc等號反例；它不是D2資料或現場錨固簽核。[19] [20]

交付完整荷載／筋層／實配／錨固、三點raw值與branch、逐式來源及指定A4。above仍PASS、h／d混用、缺guard、legacy當工程expected或C80超限仍有可接受箍筋答案即 STOP。

## W6｜D3／D4／D5出場，D6才可重排

工程負責人主持D3，審計開發主持D4，QA主持D5；發布負責人保管切換／回退包。

D3既有TB188/188、TP198/198、PF229/229，合計615/615；具名工程覆核0/3。九份fixture匯入／畫面／A4補驗27/27另列。先獨立重算三票，TB工況排序不變、TP開孔／關孔／重疊、PF有效／缺欄／還原均要核對。[4] [17]

D4最終乾淨重播原20/20、新13/13；M1–M4為4/4，M5–M6為2/2，formalD4及humanSignoff仍false。M1漏自重、M2放寬長細界線、M3兩軸代任一軸、M4取最後工況須各命中原斷言。M5須命中GLOBAL-NOT_ASSESSED；首輪5/6及最終雙層複合6/6分開保留。M6須命中ABOVE-LOCAL。編譯錯誤不計檢出，每次復原全綠。[21]

D5原44/44；新增117行為108通過、8失敗、1實機待驗。自動116/116已執行，例外0、退出1。先重驗W3／W4八行，再跑完整矩陣。iPhone Safari另記型號、iOS、URL／build、操作者及見證人；首屏、44×44目標、分頁／分享、3D、有效→無效→還原、匯出重開及原生PDF逐步交證據。Linux WebKit不替代實機。[4] [22]

D6目前STOP，不先刪相容入口。七份SKILL仍有name frontmatter，Viz已指canonical、QA仍載舊protocol；repo改名未更新已安裝副本。日後五主入口格式5/5與行為5/5分開驗；兩舊入口另驗CLI無參數／stdout／退出碼、七案46欄位、單一writer及引用解析。generator只在一次性副本跑。[23]

在遷移工作樹中，D3 的 `verify-independent.py` 及 `replay-solver.ts` 均在 `docs/audits/phase-1-d3/engineering/`；D4 `skills/structural-calculation-audit/scripts/run_d4_rehearsal.py`；D5 `skills/hkstructviz-element-layout/scripts/run_d5_browser_qa.py`。獲授權後用乾淨clone、新輸出目錄，逐命令保存stdout／stderr／退出碼；詳細參數以固定版本runner為準。[15] [17] [21]

## 七個專案Skills：任務及證據出口

1. `hk-bd-cop-structural`：W1／W2／W5、D3；交原文定位、適用guard及逐式來源。[24]
2. `rc-element-refinement`：W2–W5、D3；交固定案例、先封存手算及正反例票。[25]
3. `structural-calculation-audit`：W1–W6、D4；交三層驗證、指定錯因突變及歷史處置。[26]
4. `hkstructviz-element-layout`：W3／W4、D5；交fail-closed、同站、手機及原生A4證據。[27]
5. `github-release-changelog-sync`：W1發布審閱／W6、D6；交版本、changelog、README、build及線上fingerprint。[28]
6. `structural-qa-benchmark`：W2／W5數值容差、D6舊QA相容；交獨立數值及舊CLI／JSON契約。D1-SHEAR-01限制優先於舊vc。[29]
7. `threejs-engineering-viz`：W3卸載／W4同步、D5及D6舊Viz相容；交scene／選站證據及canonical引用解析。[30]

## PR、版本、回退及舊案各自批准

兩Draft保留獨立審閱。其他修正按票開隔離PR，列scope、前後值、calculationImpact、限制、證據SHA及GO／STOP。未來獲准產品更新才選SemVer，同步 `package.json`、`src/data/changelog.json`及README，使用專案鎖檔跑 `npm ci`、`npx tsc --noEmit`、Vitest、production build 及首載容量預算檢查。發布負責人再核對線上版本徽章、changelog、實際載入檔和指定失效／還原算例；新合併 SHA 另驗。[28]

現有workflow：main push可部署；v* tag只build/test，deploy skipped；main的workflow_dispatch可部署；沒有PR觸發。Skills-only PR #2合併main亦觸發同一流程，所以合併前一併決定發布時機。[31]

回退先停依賴受影響路徑，保留錯誤build及私有原輸入。只回退至獨立證明不受影響的build；未有便停用。main基線仍有D2限制，不能自動作安全回退點。Skill安裝則按封存manifest恢復，不解除工程限制。[26]

舊案先取得最初收到的JSON、GI及已發計算書。缺壓力欄、明確250無來源、明確250有有效GI分開處置；舊版再匯出可能把借入250寫成明確值，須追原檔。`v0.11.0–v0.16.0` 範圍內已比對的八個標籤具有相同匯入 store，只是程式追溯證據；不是八宗已核實工程個案。[5] [7]

每案歸「證據排除／受影響但決策不變／受影響須行動／未解決」，列主責、下一步及期限。現時真實舊案重播0件、母數未定；進度報已處置／已知候選，未解決及失聯另列。恢復採用與歷史事故結案各需獨立具名批准。[26]

## 首日勾選及具名簽核

- [ ] 工程主管填妥上述六個職責的姓名，確認獨立工程覆核者不是唯一計算作者。
- [ ] QA凍結各線manifest、原反例及分母；不覆寫舊expected。
- [ ] 工程負責人發布D1-SHEAR-01／D2-SLAB-01及D6 STOP限制清單。
- [ ] 開發分派W1 diff、W3閘門、W4選站契約；工程覆核者領W2／W5手算。
- [ ] QA預約iPhone及見證人；發布負責人核main觸發及回退包。
- [ ] 工程負責人建立私有舊案清冊及公開去識別化索引。

每票／每gate填：ID及狀態；主責姓名／角色［待填］；獨立覆核姓名／與作者關係［待填］；QA／實機操作者／見證人［待填］；候選及fixture／expected／matrix SHA；來源雙頁碼；raw值、單位、branch／case／station；原項／新項／人工子步驟分母；失敗／未執行／例外及退出碼；證據連結；限制及差異處置。

主責確認［姓名／日期待填］；獨立工程覆核［姓名／日期待填］；QA確認［姓名／日期待填］；恢復採用／D6／發布決定［發布及工程負責人、範圍、日期待填］。歷史事故結案另設［工程負責人／獨立覆核、個案清冊版本、日期待填］。空欄維持草稿；自動結果只能記EXECUTED，不能代填ACCEPTED。

## References

[1]: https://github.com/Dicky818/hk-struct-viz/pull/1 "Draft PR1 基腳匯入修正"
[2]: https://github.com/Dicky818/hk-struct-viz/pull/2 "Draft PR2 Geoguides 資料"
[3]: https://github.com/Dicky818/hk-struct-viz/commit/5efa71b9a3e90575374740369bba9a6964091b3f "固定 main 基線"
[4]: https://github.com/Dicky818/hk-struct-viz/blob/2ce6a522241947d141c7664c40ef3e959125112f/docs/audits/phase-1-d3-d5-results/README.md "D3至D5最終結果及D6 STOP"
[5]: https://github.com/Dicky818/hk-struct-viz/blob/cc21fbbe7b3aec2baf1988dd3b724b864e8d033f/docs/audits/pf-missing-bearing/README.md "PR1固定產品與控制證據"
[6]: https://github.com/Dicky818/hk-struct-viz/blob/50f5e3fff08461df164bd87d44853358dbd7a62c/skills/hk-bd-cop-structural/references/cedd-geoguides.md "PR2 Geoguides參考"
[7]: https://github.com/Dicky818/hk-struct-viz/blob/cc21fbbe7b3aec2baf1988dd3b724b864e8d033f/docs/audits/pf-missing-bearing/browser/REPORT.md "基腳畫面與原生A4前後證據"
[8]: https://www.cedd.gov.hk/eng/publications/geo/geoguides/index.html "CEDD官方Geoguides清單"
[9]: https://www.cedd.gov.hk/eng/publications/geo/geoguides/geo-g1/index.html "CEDD Geoguide1官方介紹"
[10]: https://github.com/Dicky818/hk-struct-viz/blob/2ce6a522241947d141c7664c40ef3e959125112f/docs/audits/phase-1-d2/slab-impact.md "樓板四路徑追蹤與限制"
[11]: https://github.com/Dicky818/hk-struct-viz/blob/2ce6a522241947d141c7664c40ef3e959125112f/docs/audits/phase-1-d3-d5-results/d4/D2-SLAB-01-results.json "四樓板原ID、完整輸入及精確原始值"
[12]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=63 "BD Concrete2013 2020 Edition Table6.3及沖切原文"
[13]: https://github.com/Dicky818/hk-struct-viz/blob/2ce6a522241947d141c7664c40ef3e959125112f/docs/audits/phase-1-d3-d5-results/d5/additional-results.json "D5八項失敗及原始行為"
[14]: https://github.com/Dicky818/hk-struct-viz/blob/5efa71b9a3e90575374740369bba9a6964091b3f/src/engine/transferSlabDesign.ts#L464-L482 "轉換板厚度模型下限"
[15]: https://github.com/Dicky818/hk-struct-viz/blob/2ce6a522241947d141c7664c40ef3e959125112f/skills/hkstructviz-element-layout/scripts/run_d5_browser_qa.py "D5無效幾何、選站及瀏覽器runner"
[16]: https://github.com/Dicky818/hk-struct-viz/blob/2ce6a522241947d141c7664c40ef3e959125112f/docs/audits/phase-1-d3-d5-results/d5/station-expected.json "固定1.50m站點及允差"
[17]: https://github.com/Dicky818/hk-struct-viz/blob/2ce6a522241947d141c7664c40ef3e959125112f/docs/audits/phase-1-d3/engineering/README.md "D3三票、原文雜湊、分母及測試入口"
[18]: https://github.com/Dicky818/hk-struct-viz/blob/2ce6a522241947d141c7664c40ef3e959125112f/skills/hk-bd-cop-structural/references/d2-transfer-locators.md "基腳、轉換板、轉換梁逐式原文定位"
[19]: https://github.com/Dicky818/hk-struct-viz/blob/2ce6a522241947d141c7664c40ef3e959125112f/docs/audits/phase-1-d2/shear-independent.md "C60及C80條件式抗剪與實配限制"
[20]: https://github.com/Dicky818/hk-struct-viz/blob/5efa71b9a3e90575374740369bba9a6964091b3f/src/engine/__tests__/beamAudit061.test.ts "既存完整C60、pitch、peak-V及等號反例"
[21]: https://github.com/Dicky818/hk-struct-viz/blob/2ce6a522241947d141c7664c40ef3e959125112f/docs/audits/phase-1-d3-d5-results/d4/execution.json "最終乾淨D4身份與指定錯因重播"
[22]: https://github.com/Dicky818/hk-struct-viz/blob/2ce6a522241947d141c7664c40ef3e959125112f/docs/audits/phase-1-d3-d5-results/d5/execution.json "D5環境、退出碼與人工留項"
[23]: https://github.com/Dicky818/hk-struct-viz/blob/2ce6a522241947d141c7664c40ef3e959125112f/docs/audits/phase-1-d1/migration-map.md "五主入口及兩舊相容契約"
[24]: https://github.com/Dicky818/hk-struct-viz/blob/2ce6a522241947d141c7664c40ef3e959125112f/skills/hk-bd-cop-structural/SKILL.md "專案BD來源Skill"
[25]: https://github.com/Dicky818/hk-struct-viz/blob/2ce6a522241947d141c7664c40ef3e959125112f/skills/rc-element-refinement/SKILL.md "專案逐輪工程覆核Skill"
[26]: https://github.com/Dicky818/hk-struct-viz/blob/2ce6a522241947d141c7664c40ef3e959125112f/skills/structural-calculation-audit/SKILL.md "專案獨立審計及歷史分流Skill"
[27]: https://github.com/Dicky818/hk-struct-viz/blob/2ce6a522241947d141c7664c40ef3e959125112f/skills/hkstructviz-element-layout/SKILL.md "專案構件畫面及A4 Skill"
[28]: https://github.com/Dicky818/hk-struct-viz/blob/2ce6a522241947d141c7664c40ef3e959125112f/skills/github-release-changelog-sync/SKILL.md "專案版本及發布Skill，觸發以實際YAML為準"
[29]: https://github.com/Dicky818/hk-struct-viz/blob/2ce6a522241947d141c7664c40ef3e959125112f/skills/structural-qa-benchmark/SKILL.md "專案舊QA入口Skill"
[30]: https://github.com/Dicky818/hk-struct-viz/blob/2ce6a522241947d141c7664c40ef3e959125112f/skills/threejs-engineering-viz/SKILL.md "專案舊Viz相容入口Skill"
[31]: https://github.com/Dicky818/hk-struct-viz/blob/5efa71b9a3e90575374740369bba9a6964091b3f/.github/workflows/deploy.yml "main-only Pages部署觸發及條件"
