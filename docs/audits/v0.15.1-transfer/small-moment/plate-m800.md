# TP-M800：已知柱端彎矩的下柱面沖切 · Column-face punching with known moment

**手算 FAIL；v0.15.1 專項及整體 PASS。** 本例把已知柱端彎矩和反力組成同一設計工況。800 kN·m 是普通平板彎矩編輯器的上限；這個檢測透過轉換板 JSON 匯入，不聲稱該編輯器在轉換模式開放。若轉換板不支援彎矩輸入，正確做法是拒絕這個設定或明示未檢核，而非按零彎矩發出 PASS。[可匯入檔](TP-M800.hkstruct.json) · [手算原值](expected.json) · [求解器原值](actual.json)。

### Step 1　選定支承與荷載面積 · Support and tributary cell

重複內跨，板網 5.0 × 5.0 m，下方內柱 400 × 400 mm；每個 25 m² 支承分擔單元有一個 2,600 kN 上柱設計荷載。R 是同工況已知之下柱豎向設計反力；以下按獨立樓層分析已給定同一接點單軸彎矩 Mₜ = 800 kN·m，另一軸取零。這不是孤立四角支承的一塊板。

### Step 2　幾何與有效高度 · Effective depth

h = 700 mm，頂筋兩方向 T32、每方向各兩層，cover = 50 mm。同 App 選用排列下，第一方向兩層中心距為 32 + 50 = 82 mm，平均筋心到頂面為 50 + 16 + 82/2 = 107 mm。第二方向筋心再深 32 mm。下柱向上沖切，板頂鋼筋受拉：dₓ = 700 − 107 = 593 mm，dᵧ = 593 − 32 = 561 mm，平均 d = (593 + 561)/2 = **577 mm**。兩方向平均是本檢核採用深度；實際工程須確認頂筋層序。

### Step 3　面荷載及支反力 · Simultaneous actions

自重 = 0.700 × 24.5 = 17.15 kN/m²；另有面恆載 5.00、活載 5.00 kN/m²。按 Table 2.1 的案例組合，wᵤ = 1.4(17.15 + 5.00) + 1.6(5.00) = **39.01 kN/m²**。上柱 Nᵤ = 2,600 kN ↓；下柱反力 R = 2,600 + 39.01 × 25 = **3,575.25 kN ↑**。[CoP Table 2.1，印刷 p. 11／PDF p. 25](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=25)。

### Step 4　已知彎矩的內柱面 · Face check using Eq. 6.40

柱面 xₛₚ = 0.400 m；完整內柱面周界 u₀ = 4 × 400 = **1,600 mm**。選定內柱與同軸彎矩後，依 [Cl. 6.1.5.6(b)，Eq. 6.40，印刷 p. 72／PDF p. 86](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=86)，Vₑff = Vₜ + 1.5 Mₜ/xₛₚ = 3,575.25 + 1.5 × 800/0.400 = **6,575.25 kN**。本算例直接用給定設計彎矩，沒有採用等效框架法下可選的折減。

按 [Cl. 6.1.5.6(d)、6.1.5.7(b)，Eq. 6.42，印刷 p. 73／PDF p. 87](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=87)，v₀ = 6,575.25 × 1,000/(1,600 × 577) = **7.1222 MPa**。C60 上限 = min(0.8√60, 7.0) = **6.1968 MPa**。7.1222 > 6.1968：**柱面 FAIL**，不能靠外圈加箍筋補救柱面超限。

### Step 5　為何 App 仍給 PASS · Replay

匯入值 `useExactMomentTransfer=true`、`mtTransferKNm=800`。v0.15.1 輸出 `punching.Mt_kNm=0`，改用 1.15R。由此得到 1.15 × 3,575.25 × 1,000/(1,600 × 577) = **4.4536 MPa**。這個 1.15 是未計算彎矩、合適內柱條件下的簡化選項，不是已知非零彎矩的包絡。App 的下柱、轉換專項及整體同報 PASS。普通平板與轉換板不是同一個運算分支；本例亦不表示普通平板忽略彎矩。對應的[正式站 A4 及原始 TeX](../qa/runs/TP-M800/)只作錯誤再現證據。
