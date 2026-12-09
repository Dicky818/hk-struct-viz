# TB-ENV：控制工況有附加柱荷載，但柱底承壓漏算 · Load-case envelope

**停用作設計判定。** 本例控制工況 LC-B 的上節點應力為 26.67 MPa，超出本例採用的節點和承壓強度；v0.15.1 顯示 7.78 MPa、`STM PASS` 和整體 `PASS`。這個差異不涉及近似容差。[程式實際值](actual.json)與[獨立參考值](expected.json)可逐項比較。

### Step 1　設計資料 · Given

匯入 [TB-ENV-AB](TB-ENV-AB.hkstruct.json)。單跨簡支梁，左鉸右滾；中心線跨距 L = 6.00 m，柱中心距左支承 a = 3.00 m。梁 b × h = 1,000 × 2,600 mm；C50；上柱與梁有效接觸面 300 × 300 mm。兩個工況均已啟用。為隔離集中荷載，關閉自重，所有分布荷載、自外加軸力均為零。這是診斷例，不是實際建築荷載表。

### Step 2　分開兩個工況 · Factored column action

柱永久作用 Gₖ = 500 kN，可變作用 Qₖ = 0。LC-B 另在**同一柱位置**施加已分項的集中力 1,700 kN，無須再乘分項系數。LC-A 的額外集中力為零。按輸入及 [Table 2.1](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=25)，案例採用 γG = 1.4、γQ = 1.6。

LC-A：Pₐ = 1.4 × 500 + 1.6 × 0 + 0 = **700 kN ↓**。LC-B：Pᵦ = 1.4 × 500 + 1.6 × 0 + 1,700 = **2,400 kN ↓**。

### Step 3　支承反力及跨中正彎矩 · Statics

由左支點取矩：Rᵣ = Pa/L；垂直力平衡：Rₗ = P − Rᵣ。LC-A：Rₗ = Rᵣ = 700 × 3/6 = 350 kN ↑；M₊ = 350 × 3 = 1,050 kN·m。LC-B：Rₗ = Rᵣ = 2,400 × 3/6 = **1,200 kN ↑**；M₊ = 1,200 × 3 = **3,600 kN·m**。兩組解獨立平衡。中心荷載、反力和節點應力須來自同一工況。

### Step 4　上節點及界面 · Upper node and bearing

獨立取力除以真實接觸面：A₁ = 300 × 300 = 90,000 mm²。LC-A：σ = 700 × 1,000/90,000 = **7.7778 N/mm²**。LC-B：σ = 2,400 × 1,000/90,000 = **26.6667 N/mm²**，控制。此處只作上方受力面的必要檢核；其他節點面仍須逐面覆核。

同 App 固定取約束修正 m = 1.0。依 [2024 年 4 月修訂 Cl. 6.9.3.2，Eq. 6.75，印刷/PDF p. 8](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e_amendment202404.pdf#page=8)，C–C–C 節點強度 = 0.45 × 1 × 50 = **22.50 MPa**。LC-B 的 26.67 > 22.50：**FAIL**。如按 App 的墊層混凝土承壓假設，另依 [Cl. 6.9.3.3，Eq. 6.79，p. 9](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e_amendment202404.pdf#page=9)，強度 = 0.40 × 1 × 50 = **20.00 MPa**，同樣 FAIL。Eq. 6.79 的適用條件是 bedded bearing，不把它推廣至一切現澆界面。

### Step 5　同工況換序 · Order-invariance test

匯入 [TB-ENV-BA](TB-ENV-BA.hkstruct.json)。只將列表 `[A,B]` 改成 `[B,A]`；由於仍是相同兩組荷載，Step 2–4 的包絡及判定不應改變。v0.15.1 在兩次均正確找出 LC-B 控制 M、V，亦顯示 3,600 kN·m；但 STM 支反力由 350 改成 1,200 kN，壓桿應力由 0.838 改成 2.872 MPa。兩次的上柱承壓仍停於 7.78 MPa。只調順序可改變專項需求，不能靠把最大荷載工況排第一來修補。

### Step 6　錯在哪裡 · Decision path

[每工況靜力輸入](https://github.com/Dicky818/hk-struct-viz/blob/7377333ac3e3ece53b9acd77e1cb4e498b469531/src/engine/beamSolver.ts#L1088-L1095)包括 `extraPoint_kN`；[一般柱荷載摘要](https://github.com/Dicky818/hk-struct-viz/blob/7377333ac3e3ece53b9acd77e1cb4e498b469531/src/engine/beamSolver.ts#L1457)不包括這項作用。[專項組裝](https://github.com/Dicky818/hk-struct-viz/blob/7377333ac3e3ece53b9acd77e1cb4e498b469531/src/engine/beamSolver.ts#L2252-L2269)混用了該摘要、第一個已啟用工況的支反力，以及所有工況的彎矩／剪力包絡。建議逐個工況和真實跨段求解節點及桿力，再沿每項檢核取包絡，保留控制工況及支點編號。回歸驗收須同時證明 AB／BA 一致，兩者均輸出承壓 FAIL，停用 B 後回到 A 的局部結果。

![同一 LC-B 的 2,400 kN 上柱、每端 1,200 kN 反力，以及手算 26.67 MPa 超出 22.50 MPa 節點強度](TB-ENV-load-path.png)
