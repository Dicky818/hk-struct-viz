# Wall v0.6.1：反向作用、內部控制截面及依賴門檻審計

## 1. 結論與修正分類

本輪只使用一個可完整匯入的資料集：`src/data/audit061/wall.json`。以未修改前保存的 **v0.6.0 實際 Wall 引擎**執行，再以不引用任何 TypeScript 引擎的 Python 獨立計算，最後重跑 v0.6.1。原版沒有被證實的 N、V、M 或垂直配筋算術錯誤；全部 41 個原版／最終截面數值完全相同，局部配筋結果亦完全相同。

證實的缺口屬於**控制結果及依賴的展示**：原版已在 `stations` 加入內部 V=0 與 M=0 點，但公開「覆核點」表只列底／頂兩端；沒有結構化的真實最大絕對彎矩、控制高度／工況與其共存 N/V/M。反向作用使兩端 M 都等於零，不能由此推論全牆 M=0。原版圖及可選截面的算術已可顯示內部 M，本輪不宣稱「原版完全看不到內部作用」。

另一個已核實的展示依賴缺口：原版 `WallDetailing` 被置於分析有效的 JSX 分支內，故 **L/t=4** 時分析依守則被阻止，但本來可依 Cl.9.6.1 獨立求出的條件式局部垂直筋數值也被隱藏。最終版分離兩個展示門檻，不變更任一規範邊界，也不新增承載力模型。無效匯入仍由 store 的完整資料驗證阻止，絕不重新啟用來源不明的舊數字。

## 2. 固定資料集、作用與單位

```json
{
  "element": "wall",
  "inputs": {
    "heightM": 6,
    "lengthM": 3,
    "thicknessMm": 250,
    "topHkN": -30,
    "udlKNm": 10,
    "topNkN": 600,
    "includeSelfWeight": true,
    "gammaG": 1.4
  },
  "bars": { "verticalDiaMm": 12, "verticalSpacingMm": 200 },
  "stationM": 3
}
```

模型為實心矩形、等截面、底固頂自由的單一隔離牆；只求**牆平面內一階全截面作用**。z 自固定底向上，a=H−z 是截面上方牆高；+N 為壓力，+P 與 +q 採相同牆平面水平方向。P=−30 kN 是頂部集中水平力，q=+10 kN/m 是沿**牆高**的水平線荷載，並非 kN/m² 風壓或每米牆長作用。Ntop=+600 kN 不得重複包含本牆自重。頂部截面位於集中荷載之下 Top⁻，故其 V=−30 kN、N=600 kN 並不等於零。

P、q、Ntop 是同一 LC-1 已分項並已分配至本牆的輸入；γG=1.4 只乘一次特徵自重，並非通用風荷載組合係數。本算例是指定作用的力學覆核，沒有聲稱這組反向作用就是某個已核准建築荷載組合。

## 3. 規範及手冊的已核對來源

以下 PDF 頁採從第一頁起算的一基序號，與印刷頁分開。本輪直接讀取 `/tmp/CoP_SUC2013e.pdf`、`/tmp/cop-amend-202202.pdf`、`/tmp/cop-amend-202306.pdf`、`/tmp/cop-amend-202404.pdf`、`/tmp/DIL2011e.pdf` 及 `/tmp/wall-manual-audit/ha-manual.pdf`；節錄只供本地核對，不交付完整第三方 PDF。

| 用途 | 原始來源及條文 | 印刷頁 | PDF 頁 | 適用及限制 |
|---|---|---:|---:|---|
| 分析牆定義 | BD Concrete CoP 2013 (2020 Edition), Cl.1.4.4 | 3 | 17 | 牆長大於四倍厚度，不是 ≥4 |
| 分析構件分類、共存作用 | 同上，Cl.5.2.1.1(e)、5.1.3.3 | 36 | 50 | 分析 L/t>4；最大 M 須配共存 N，不拼接各自極值 |
| 整體分配與二階範圍 | 同上，Cl.5.3–5.4 | 43 | 57 | 全局偏心、剪心、牆間相互作用、非對稱、軸剪組合；本工具未求解 |
| 單牆面內靜力法 | 同上，Cl.6.2.2.2(d) | 86 | 100 | 單牆面內水平作用的彎矩可用靜力求取；本頁 V/M/N 及極值算法不是守則編號公式 |
| 條件式局部牆配筋門檻 | 同上，Cl.9.6.1 | 143 | 157 | L/t≥4，鋼筋須計入強度分析；以面外彎曲為主則用樓板規則 |
| 垂直筋最小／最大／間距 | 同上，Cl.9.6.2 | 144 | 158 | 最小0.4%；最小筋控制時各面一半；非搭接最大4%；間距≤min(3t,400 mm) |
| 未檢查的其他配筋 | 同上，Cl.9.6.3–9.6.4、9.9.3 | 144、152–154 | 158、166–168 | 水平筋、橫向拉結、延性及邊界構件未由本模型檢查 |
| 自重依實際密度求取 | BD Dead and Imposed Loads 2011 (2021 Edition), Cl.2.2.1.1 | 2 | 6 | 特徵自重先由幾何及密度求得，再按已指定工況乘γG |
| 普通鋼筋混凝土密度 | 同上，Appendix A | 20 | 24 | Reinforced concrete=24.5 kN/m³，不是強度或剛度參數 |
| 組合分項系數警示 | Concrete CoP, Table 2.1 | 11 | 25 | 依正式組合決定；不能將本例γG套到所有P、q、Ntop |
| 次級手冊說明 | HA網站提供的 September 2013《Manual for Design and Detailing of Reinforced Concrete to the Code of Practice for Structural Use of Concrete 2013》§7.1–7.7.1 | 106–108 | 110–112 | §7.1.4重述0.4%／4%；Example7.1是C45、300×3000 mm、N=27000 kN、Mx=4500 kN·m的強度例，並非本例驗證 |

已交叉核對三份修訂表：2022-02 涉及 plain concrete **linings** Cl.6.2.3，2023-06 涉及接駁器／梁箍替代排列，2024-04 包括接駁器、strut-and-tie Cl.6.9、柱箍及其他項目；所用 Cl.6.2.2.2(d)、9.6.1–9.6.2 未被這三份修訂替換。這不代表所有一般條文、後續修訂或實際工程均不影響牆設計。

手冊是**次級解釋來源**，不是 BD 規範或修訂。手冊 §7.9／Appendix G 的建議牆抗剪方法、修改 ACI 公式不能當成 BD 編號公式；本輪沒有採用。亦沒有將受特定 stocky/braced/近對稱條件限制的 Eq.6.59 當作通用 N–M 容量，更沒有使用素牆 Cl.6.2.2.3(r) 宣告 RC 牆抗剪通過。

原文網址：

- [BD Concrete CoP 2013 (2020 Edition)](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf)
- [2022-02修訂](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e_amendment202202.pdf)、[2023-06修訂](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e_amendment202306.pdf)、[2024-04修訂](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e_amendment202404.pdf)
- [BD Dead and Imposed Loads 2011 (2021 Edition)](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/DIL2011e.pdf)
- [HA提供的September 2013手冊](https://www.housingauthority.gov.hk/common/pdf/business-partnerships/resources/concrete.pdf)

## 4. 獨立正算：幾何 → 自重 → 同截面作用 → 控制候選

### 4.1 幾何及自重

牆長厚比 L/t=3/(250/1000)=**12>4**，分析適用。全牆面積 A=L(t/1000)=3×0.25=**0.75 m²**；沿牆高的特徵自重 wk=24.5A=**18.375 kN/m**；自重啟用時 wd=γGwk=1.4×18.375=**25.725 kN/m**。這些是幾何、密度及指定工況，不涉及 fcu、fy、剛度或承載力。

### 4.2 作用主公式及同截面代入

由截面上方的荷載平衡獨立推導：

\[
V(z)=P+q(H-z),\quad M(z)=P(H-z)+\frac{q(H-z)^2}{2},\quad N(z)=N_{top}+I_G\gamma_Gw_k(H-z).
\]

I_G 為自重開關 1／0。不得由四捨五入後圖值再求 N/V/M，也不得將最大 M 配底部最大 N/V。

| 同一LC-1截面 | a (m) | N代入 (kN) | V代入 (kN) | M代入 (kN·m) |
|---|---:|---|---|---|
| BASE，z=0 m | 6 | 600+25.725×6=**754.35** | −30+10×6=**+30** | −30×6+10×6²/2=**0** |
| TOP⁻，z=6 m | 0 | 600+25.725×0=**600** | −30+10×0=**−30** | −30×0+10×0²/2=**0** |
| INTERIOR，z=3 m | 3 | 600+25.725×3=**677.175** | −30+10×3=**0** | −30×3+10×3²/2=**−45** |

檢核方向關係為 dM/dz=−V、dV/dz=−q、dN/dz=−wd。既有 Wall 回歸以中央差分檢查這些關係，反力平衡採1e−4 kN／kN·m量級絕對誤差。

### 4.3 真正最大絕對彎矩及同截面作用

在連續二次 M(z) 的有限區間，|M|最大值只須比較兩端與有效的內部駐點：

\[
\frac{dM}{dz}=-V=0\Rightarrow H-z_*=-P/q=3\Rightarrow z_*=H+P/q=3\ \mathrm{m}.
\]

因此 |M|max=max(|0|,|0|,|−45|)=**45 kN·m**；控制身份為 **LC-1 / INTERIOR_V_ZERO / z=3 m**，保留 signed M=−45 kN·m，且共存 **N=677.175 kN、V=0 kN**。底部 N=754.35 kN 與 V=30 kN 不能混成此控制截面的作用組。

極值是平衡及微分推導，不是新容量模型或守則編號公式。M=0 的內部零點仍留在原有圖用 `stations` 中，但非零 |M| 最大值不會被 M=0 點控制。q=0 不除以零、不杜撰駐點；P=q=0 時 M 在**所有高度**為常數零，不唯一標示底部控制。模型沒有輸入頂部偶矩，故沒有非零常數 M 的支援情形。等 |M| 的候選完整列出，僅以 `32*Number.EPSILON*|M|max` 容許浮點捨入誤差，不能按畫面小數或0.5%工程容差將相近候選當成並列。

## 5. 獨立正算：每米垂直配筋（不是全牆需求或容量）

本例每面相同12 mm@200 mm，非搭接區。以下只是均勻1 m條帶面積密度，不是整數鋼筋根數表。

\[
A_{c,1m}=1000t=250000\ \mathrm{mm^2/m};\quad
A_{s,v}=2\frac{\pi d_v^2}{4}\frac{1000}{s_v}=1130.9733552923256\ \mathrm{mm^2/m}.
\]

| 項目 | 公式／代入 | 獨立結果 |
|---|---|---:|
| 兩面合計實配 | 2×π×12²/4×1000/200 | 1130.9733552923256 mm²/m |
| 每面實配 | As,v/2 | 565.4866776461628 mm²/m |
| 最小合計 | 0.004×250000 | 1000 mm²/m |
| 每面最小參考 | 0.002×250000 | 500 mm²/m |
| 非搭接最大 | 0.04×250000 | 10000 mm²/m |
| 配筋百分比 | 100×1130.9733552923256/250000 | 0.4523893421169302% |
| 最大中心間距 | min(3×250,400)=min(750,400) | 400 mm |

本例最小、最大與間距的**局部算術比較符合**。兩面相等由輸入模型固定；守則「每面一半」的措詞是最小配筋控制設計時，而本模型未計算強度所需鋼筋，因此不宣稱已證明最小筋控制強度設計。L/t≥4 只是 Cl.9.6.1 的局部幾何門檻，鋼筋計入強度分析、不是面外彎曲為主的條件仍須工程師確認。此結果不等於整牆 PASS、N–M容量或抗剪安全。

## 6. 實際 v0.6.0 → 獨立值 → 最終結果

修改前複製的 v0.6.0 引擎可從該 Git tag 取得，審計所記 SHA-256：

- `wallSolver.ts`：`18a92bb24440a6d9147ba0c41efb7652e78b2415f073a9564b08ea4ebf46bb85`
- `wallDetailing.ts`：`4fec853a91f11a5af9ce655ec9ba962e0eb20479126b59efdc377457319bb6ab`

原版／最終 JSON 為實際引擎執行輸出，不是依舊畫面猜測值。Python 使用 `math.pi` 和獨立平衡式，完全不呼叫被測函數。

| 量／身份 | v0.6.0 實際 | Python 獨立 | v0.6.1 最終 | 影響 |
|---|---:|---:|---:|---|
| A (m²) | 0.75 | 0.75 | 0.75 | 不變 |
| wk (kN/m) | 18.375 | 18.375 | 18.375 | 不變 |
| 底N (kN) | 754.35 | 754.35 | 754.35 | 不變 |
| 底V (kN) | +30 | +30 | +30 | 不變 |
| 底／頂M (kN·m) | 0／0 | 0／0 | 0／0 | 不變 |
| z=3的N/V/M | 677.175／0／−45 | 677.175／0／−45 | 677.175／0／−45 | 不變 |
| 最大絕對M及控制身份 | 內部已有z=3值，但無結構化控制結果 | 45，LC-1，z=3 | `momentEnvelope`=45，LC-1，INTERIOR，z=3 | 補足候選／控制結果 |
| 兩面As (mm²/m) | 1130.9733552923256 | 1130.9733552923256 | 1130.9733552923256 | 不變 |
| 局部min/max/spacing | true／true／true | 符合上述獨立比較 | true／true／true | 不變，不是全局PASS |
| 公開覆核表 | 僅BASE、TOP⁻ | 必須含有效內部候選 | BASE、TOP⁻、INTERIOR及共存作用 | 展示修正 |
| L/t=4時局部配筋 | 引擎可用，工作區隱藏 | 分析>4，配筋≥4獨立 | 分析阻止，條件式配筋仍可見 | 分離依賴門檻 |

## 7. 計算與公開報表的先後依賴

原版 action trace 的實際順序：

`wall-applicability → wall-area → wall-weight → wall-base-n → wall-base-v → wall-base-m → wall-global-allocation`

最終順序：

`wall-applicability → wall-global-allocation → wall-area → wall-weight → wall-base-n → wall-base-v → wall-base-m → wall-moment-candidates → wall-governing-moment`

幾何及完整作用輸入驗證仍先於計算；無效輸入返回無 stations、無 base/top、`momentEnvelope=null`，不借用先前成功結果。全局分配限制提前作為先決範圍提示，而非算完後似乎完成設計的結論。A、wk先於任何需要它們的N，自重factor只作用一次。全部候選先成立後才選控制，控制N/V/M來自相同候選物件，不再由個別最大值拼湊。

局部配筋獨立依賴為：

`有效幾何及L/t≥4 → 有效HK標稱直徑／正間距／明顯放置排除 → Ac及實配As → min/face/max/spacing比較 → rho`

原版局部引擎此算術順序已正確，本輪保留。無效直徑／間距／幾何時不輸出凍結的As或局部判定；有效局部幾何但不合法的作用輸入不會被當成容量依據，局部數值明確標示獨立條件式檢查。公開 UI 和 print 使用相同 `WallResult.momentEnvelope`，候選容器沒有 `print:hidden`；只隱藏互動選截面按鈕。選截面可將圖和逐步代入同步至候選的精確z。配筋深入步驟已排列為**主公式 → 當前數值 → 代入 → 來源**。

## 8. 重跑、測試與公開結果證據

從儲存庫根目錄：

```bash
python3 src/engine/__tests__/wallAudit061.reference.py
npm test -- src/engine/__tests__/wallAudit061.test.ts src/components/__tests__/wallAudit061.test.tsx
npm test -- src/engine/__tests__/wallSolver.test.ts src/engine/__tests__/wallDetailing.test.ts src/engine/__tests__/wallAudit061.test.ts src/components/__tests__/wallVisuals.test.tsx src/components/__tests__/wallDetailing.test.tsx src/components/__tests__/wallAudit061.test.tsx src/data/__tests__/wallProject.test.ts
npm test
npm run build
```

公開重做：執行 `python3 src/engine/__tests__/wallAudit061.reference.py` 得到獨立手算；執行 [兩版引擎的重算指令](README.md#如何重算--reproduce) 比對固定底、頂、指定及控制截面。所有站點／配筋比較在開發驗證中另以兩版未取整輸出進行，截面選點與門檻另有 Vitest 回歸。

兩份比對均 PASS；所有41個截面與局部配筋完整比對不變。嚴格數值測試用1e−10相對／1e−9有單位絕對容差（近零），比QA基準0.5%更嚴；工況、候選種類與門檻分支完全一致。

回歸另包含**同一資料集的單項變化**，不是另增可匯入資料集：自重關閉只改N；P=−31時非網格z=2.9內部控制；P=−23時V=0點z=3.7的M=−26.45不及底部+42，必須仍由BASE控制；q=0；P=q=0所有高度；等|M|並列及微擾不並列；L/t=4／略低於4；無效作用、無效配筋不留舊值。這特別防止把「有效V=0候選」誤認為「必然控制」。

公開 UI／報表使用 `renderToStaticMarkup` 執行實際 `WallWorkspace`、`WallWorkings`、`WallCheckStations`；最終輸出 `/tmp/audit061-wall-evidence/final.html` 驗證三列、|M|max、工況／高度、同截面值、每米配筋及限制文字。原版覆核表的 SSR 輸出 `/tmp/audit061-wall-evidence/old.html` 是依修改前已讀取的 JSX 分支還原，配合保存的原版引擎執行；不是保留的原版瀏覽器快照，亦不聲稱已驗收舊版線上部署。最終真正瀏覽器、手機、print媒體和GitHub Pages部署驗收交由主代理統一進行，避免並行任務控制同一瀏覽器。

可供瀏覽器驗收的hooks：`wall-moment-candidates`、`wall-candidate-BASE`、`wall-candidate-TOP`、`wall-candidate-INTERIOR_V_ZERO`、`wall-governing-summary`、`wall-independent-detailing`、`wall-action-N/V/M`；候選列含精確 `data-z-m` 與 `data-governing`，按鈕文字為「查看同截面 / Select cut」。

最終Wall套件7檔117測試通過；當下共享工作樹全套32檔427測試通過，TypeScript及production build通過（Vite既有大chunk警告，非Wall計算失敗）。這是當下共享工作樹的結果，非整個版本已發布的聲明。

## 9. 未驗證及不宣稱事項

不新增 fcu／fy、N–M互制、抗剪容量、所需強度配筋、二階效果、面外穩定、有效高度、支承／基礎、水平筋、橫向拉結、邊界構件、錨固／搭接、開洞、裂縫或保護層。既有有效局部配筋判定只代表該三項算術比較；**全牆不提供全局 PASS**。任意無效匯入仍停算，未把parse失敗後的fallback當成輸入結果展示。此輪改善的重點是「計算正確但控制資訊未完整公開」及「獨立局部檢查被不相關展示門檻遮蔽」，不是捏造原版強度失效或改寫未支援的容量模型。
