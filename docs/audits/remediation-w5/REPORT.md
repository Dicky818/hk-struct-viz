# W5：容量邊界及小孔例外已修復，工程放行仍待具名簽核

W5 候選已移除基腳四容量判定的 `1e-6` padding。未有鄰柱條件證據的轉換板小孔，一律不採豁免。最終 Vitest 為 **687/687**，TypeScript 及 production build 通過。人工工程簽核為 **0/3**；狀態是 EXECUTED／draft，不是 ACCEPTED 或恢復採用批准。

作者：Manus AI。日期：2026-12-09，香港時間。本輪沒有使用瀏覽器，沒有 commit、push、部署或修改版本。`README.md`、changelog、package 版本及鎖檔均無修改。手動寫入只限 `/home/ubuntu/hksv-repair-w5`；其他 worktree 及已安裝 skills 只讀。

## 候選身份及修改範圍

基線 HEAD 為 `cc21fbbe7b3aec2baf1988dd3b724b864e8d033f`。交付是未提交的 dirty worktree，不宣稱有新的 Git SHA。候選來源、三份測試、package／鎖檔及工具版本的完整 SHA-256 見 [candidate-manifest.json](candidate-manifest.json)。最終全包逐檔雜湊見 [SHA256SUMS](SHA256SUMS)。

產品只改 `src/engine/padFootingSolver.ts`、`src/engine/transferSlabDesign.ts` 和 `src/types/slab.ts`。新增測試為 `remediationW5.test.ts`、`remediationW5ExactEquality.test.ts` 及 `remediationW5Presentation.test.tsx`。證據及可重播腳本均在本目錄。

## 原文及適用條件

已讀專案香港 CoP、structural-calculation-audit、structural-qa-benchmark skills 及其混凝土／地基參考。已讀 `/home/ubuntu/hksv-phase1` 的 D3 工程索引、PF1／TP08 票、D2 transfer locators，以及 C60／C80 條件式分析。原票及原封存 expected 沒有更改。

本輪直接核對既有官方本地 PDF：Concrete 2020 Edition 的 PDF61、74、87–90、111、150，以及 Foundations 2024 Edition 的 PDF57。PDF89–90 同時閱讀抽取文字及實際頁面。這是具名文件核對，沒有另作網上最新版本查詢。2022／2023／2024 混凝土及 2025-09 地基修訂身份／範圍承接已讀 locators，沒有宣稱重新逐頁覆核完整修訂。[1] [2]

Concrete PDF SHA-256 為 `2af81851e1db0a7ce9bdd96d6714885d7d6fc408861060aeec247935da1e5664`。Foundations PDF SHA-256 為 `a3c1721c6d95d045ad9d188cd60aac71840fd26f0a8a0044d57485d196ec306d`。與 D3 登記一致；完整 PDF 或圖頁沒有加入儲存庫。

Cl.6.1.5.7(g)（印刷75／PDF89）要求孔洞距受載區邊緣嚴格 `<6d` 才扣除徑向無效周長。投影起點是受載區形心；Fig6.14 在印刷76／PDF90。小孔例外另要求 single hole、adjacent to column，且 greatest width 嚴格 `<min(column side/4, slab depth/2)`。這裡 slab depth 為總厚 h，並非 effective depth d。[1]

Foundations Cl.4.4.1 在印刷49／PDF57，沉降句限 not founded on rock 的 pad footings。Table9.1 在印刷136／PDF150。Eq6.42 的 u0 柱面、Eq6.43 的有效外周應力均在印刷73／PDF87。首圈 1.5d 條文在印刷74／PDF88。[1] [2]

## 基腳容量修復及等號處理

抗彎 `utilRatio`、全寬單向剪 `utilRatio`、柱面有 MPa 單位的剪應力，以及外周沖切 `utilRatio`，均改用 raw 門檻，沒有數值 padding。抗彎仍保留 `K>K′` 的先決 FAIL；blocked 及越界 NOT_ASSESSED 的優先次序不改。

原碼新測實際重現五個 false PASS：抗彎、單向剪 X、單向剪 Y、沖切的 target `1.0000005`，以及柱面 `limit+0.0000005 MPa`。候選五項均為 FAIL。低點 target `0.9999995` 仍通過；三點近似值及各方向的未取整結果見 [candidate-raw.json](candidate-raw.json)。

等號沒有以顯示值代替 raw 值。首批 target=1 的抗彎及兩個單向剪，實際為 `0.9999999999999999`，所以沒有把它們稱作 machine-exact 等號。另以不匯入產品的獨立 binary64 公式先封存 [exact-runtime-expected.json](exact-runtime-expected.json)，再實測三項 `utilRatio === 1`：抗彎、單向剪 X／Y 全部 PASS。原首批封存不覆寫。Python 補充封存亦保留，runtime 補充明示了跨數學函式實作的 ULP 差異。

首批沖切 raw 正好為 1，柱面 raw 正好為 `4.732863826479693 MPa`，兩者均實測等號 PASS。柱面「should not exceed」支持 `≤`。既有沖切等號使用 Cl.6.1.5.7(f) 的 does not exceed；Cl.6.1.5.7(d) 及 footing Cl.6.7.2.4(b) 則寫 `v<vc`。本輪只移除 padding，保留既有 `≤` 軟件分支並在產品 outer step 明示此差異；等號工程適用解釋仍待工程負責人及獨立覆核者具名定案，未據此放行。[1]

未刪除幾何及數值算法容差。保留近零偏心分類、`overhang<=1e-6 m`、完整沖切周長的 `1e-6 m` 安全間隔、核心邊界偵測、cracked-base 收斂及射線相交容差。專項測試覆核近零彎矩、接近邊緣周長及退化單向剪截面的原分類；它們沒有變成容量 padding。

## 轉換板小孔及多孔

原碼 `<=min(cx/4,cy/4,dAvg/2)` 豁免已移除。候選仍計算 strict width eligibility，但只供追溯：`max(wx,wy)<min(cx/4,cy/4,h/2)`。沒有經核實的鄰柱定義或證據，故 `openingIgnoredSmall` 不會為 true。孔洞位於 6d 內、只輸入一個矩形，或幾何上碰到柱面，都不被當成鄰柱證據。

已測 299.999／300／300.001 mm，分別配觸柱面及獨立孔位置，共六例；全部不豁免，徑向扣減與獨立閉式幾何吻合。另測 h=600、d_top=477、孔寬275 mm：h/2=300 而 d/2=238.5，產品 width guard 顯示寬度 eligible，但鄰柱未核實，仍扣减。`<6d` 的低／等／高三點為距離 `6d−0.001`、`6d`、`6d+0.001 mm`，只有低點觸發。

新增可選 `openingCount` 是 transfer-plate 未支援多孔的 guard，並非多孔設計功能。明確宣告兩孔時，下柱局部為 NOT_ASSESSED；原矩形扣減只作診斷。真實 import router → store → JSON 重開仍保留孔數和該狀態，A4 workings 顯示具體原因。舊檔省略孔數保留既有單一輸入矩形模型，沒有因省略而取得小孔例外資格。

TP08 大孔扣減仍為 `1651.3333333333337 mm`，獨立值為 `1651.3333333333333 mm`；gross `29724 mm`、effective `28072.666666666668 mm`。TP08-off 扣減0，gross 不變。TP04 上／下沖切及整體仍為 NOT_ASSESSED。多受載區重疊是模型 guard，Fig6.15 仍不被標作通用重疊算法。

限制：只有一個矩形孔的射線／交段算法；未建立多孔投影聯集、任意 polygon、真實孔數詳圖核實或一般鄰柱認定契約。孔洞本身的面荷載空洞仍未扣除。上柱周界附近孔洞及自由邊兩候選的完整一般化工程核算屬待覆核範圍。

## 產品 workings 與 provenance

保留原 summary step IDs，將它們的混合頁碼引用收窄為接口／摘要。另加逐式行，列出 raw 代入、單位、公式、guard 和精確來源。

基腳新增沉降接口 PDF57、X／Y最低筋 Table9.1／PDF150、抗彎原式 PDF61、無箍筋 vc Table6.3／PDF63、柱面 Eq6.42／PDF87、外周 Eq6.43／PDF87 及 1.5d 幾何／PDF88。最低筋用 h；抗彎與剪應力用各自有效 d。rho 幾何平均、最低表首行選擇及矩形幾何明示為模型，未捏造 BD 式號。有效受拉筋／錨固未驗證的 vc 行保留 NOT_ASSESSED 限制，不改既有 solver verdict 數值。

轉換板新增 width guard／PDF89、radial geometry／PDF90、face Eq6.42 和 outer Eq6.43／PDF87。徑向算法標為 `numerical`。產品 note 分清 `<6d` 條文、圖示與軟件交段；原 summary 仍作導覽，不是每式唯一原文來源。

非瀏覽器 presentation integration 原有一項失敗：多孔具體 NOT_ASSESSED 原因未进入 A4 step note。保留 [presentation-red.log](presentation-red.log)，修正產品 note 後為4/4。使用真實 router／store及產品 workspace、CopDrawer、Slab A4 render；只對 SSR store hook、3D與 beforeprint hook作適配。這驗證輸出 markup，不驗 beforeprint 原生事件、PDF分頁或實機。

## C60／C80限制

本輪沒有修改 legacy benchmark、D2 原值或 `beamAudit061.test.ts`，亦沒有把缺資料的 C60／C80 舊參考補成「已實配」。獨立公式保留 C60 最低箍筋 `0.36148157161502015 mm²/mm`；D2 六項輸入沒有 Asv／spacing／錨固，實配狀態繼續 NOT_ASSESSED。

C80 固定 D2 例 V=1200 kN，大於 `7×300×535/1000=1123.5 kN`。增加箍筋不能解除截面剪應力上限；可接受設計箍筋答案仍應為 null。既有完整 C60 UDL、2T6不可行 pitch、peak V上限、C80 crushing/null及0.5vc等號反例重跑8/8。這些是既有合成 fixture 驗證，不是 D2 實配資料或現場錨固簽核。

## 實際命令及結果

全部命令在 `/home/ubuntu/hksv-repair-w5` 執行；stdout／stderr 合存對應 `.log`，退出碼存 `.exit`。

```bash
# 首次獨立預期：已封存；重跑刻意拒絕覆寫，勿刪原 expected。
python3 docs/audits/remediation-w5/freeze-expected.py

# 此命令先在未改產品執行：red 13 failed / 18 passed，共31，退出1。
# 修正後同一測試：31/31，退出0。
npx vitest run src/engine/__tests__/remediationW5.test.ts

# 補充先封存的 machine-exact 控制：3/3，退出0。
npx vitest run src/engine/__tests__/remediationW5ExactEquality.test.ts

# screen/A4 非瀏覽器 markup及真實路由：修復前3/4，修復後4/4，退出0。
npx vitest run src/engine/__tests__/remediationW5Presentation.test.tsx

# W5六故障6/6指定錯因命中；每次復原31/31、hash回原值；退出0。
python3 docs/audits/remediation-w5/run-mutations.py

# canonical四故障4/4指定錯因命中；scratch在本worktree內；退出0。
python3 docs/audits/remediation-w5/run-canonical-mutations.py

# Pilot A/B/C、原閘門及遷移：20/20，退出0。
AUDIT_REPO_ROOT=/home/ubuntu/hksv-repair-w5 AUDIT_STRICT_EXIT=1 \
  node node_modules/vite-node/vite-node.mjs \
  skills/structural-calculation-audit/scripts/run_calculation_audit.ts

# D3四fixture真實匯入、15容量及6孔洞raw；先驗原expected hash；退出0。
node node_modules/vite-node/vite-node.mjs \
  docs/audits/remediation-w5/replay-candidate.ts

# 既有指定controls：8+16+43=67/67，退出0。
npx vitest run src/engine/__tests__/beamAudit061.test.ts \
  src/engine/__tests__/transferBeamAndSlab.test.ts \
  src/engine/__tests__/padFootingBearingImport.test.ts

# 最終687/687、56 files，退出0；型別退出0。
npx vitest run
npx tsc --noEmit

# 產品source最後變更後build成功，退出0；之後只增精確等號測試及證據。
npm run build

git diff --check
sha256sum -c docs/audits/remediation-w5/SHA256SUMS
```

最終完整測試見 [release-candidate-vitest.log](release-candidate-vitest.log)，型別見 [release-candidate-tsc.log](release-candidate-tsc.log)，build見 [final-build.log](final-build.log)。專項原 red／green 見 [red.log](red.log) 及 [green.log](green.log)。首批六故障結果另保留在 `first-mutation-run/`；最終 source 重跑結果見 [mutation-results.json](mutation-results.json)。canonical 四故障見 [canonical-mutations.log](canonical-mutations.log)。W5及canonical分母分開，編譯錯誤沒有計作檢出。

新增測試共38：Rule／數值及來源31，machine-exact3，非瀏覽器產品presentation4。最終全套687包括原649，不是687條獨立守則。正式瀏覽器E2E、原生PDF及真實實機本輪執行0項，沒有用SSR結果補入其分母。

## 待具名簽核及未完成清單

- 工程負責人［未指定／未簽］：定案 footing 沖切 `v=vc` 的條文適用；批准或收緊現有等號分支。小孔例外繼續不豁免，直至明確單孔及鄰柱工程契約獲批准。
- 獨立工程覆核者［未指定／未簽］：覆核封存 inputs、原式、適用guard、raw三點、h≠d及幾何力學；不得由唯一計算作者兼任唯一checker。核對真實受拉筋延伸、集中配置與錨固；C60／C80缺實配舊參考限制維持。
- QA／發布負責人［未指定／未簽］：同一候選重驗真實 screen→儲存→重開→分享→beforeprint→原生A4；核對各新增逐式行、局部狀態、手機及實機。瀏覽器被本任務禁止，這些未執行。
- 工程及發布負責人［未指定／未簽］：D3／D4／D5正式gate、恢復採用及發布另作批准；本包未解除D2-SLAB-01或D6 STOP。未建立整棟global FEA、STM節點詳圖、真實多孔聯集及一般自由邊候選模型。
- 歷史事故主責／独立覆核［未指定／未簽］：真實已發計算書及舊案重播0件，母數未定。容量padding及小孔豁免的歷史影響須另作候選清冊，分別決定決策是否改變。發布修復與歷史事故結案維持兩道獨立簽核。

## References

[1]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf "BD Code of Practice for Structural Use of Concrete 2013, 2020 Edition；PDF61、74、87–90、111、150"
[2]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/FoundationCode2017.pdf "BD Code of Practice for Foundations 2017, 2024 Edition；Cl.4.3／4.4.1 印刷49／PDF57"
