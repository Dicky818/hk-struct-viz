# D2 transfer locators — 轉換構件來源定位

Use the BD *Code of Practice for Structural Use of Concrete 2013 (2020 Edition)* with the February 2022, June 2023 and April 2024 amendment schedules. 本定位於 2026-12-09 核對官方索引、原文及圖示；只核實來源，沒有檢查 HKStructViz 程式、計算結果或列印實作。`pdfPage` 一律由所引 PDF 首頁起算，one-based；printed page 是紙本頁標。混凝土基準 PDF 共 212 頁，以下正文頁碼偏移為 +14；修訂 PDF 頁碼須獨立計算。[1] [2] [3] [4] [5]

## Cl.6.9 struts, ties and nodes — 壓桿、拉桿及節點

Locate Cl.6.9 in **April 2024 Amendments, Item 8, printed pp.-5- to -11- / PDF pp.5–11**, not in the unamended 2020 base PDF. Item 7 on PDF p.5 also changes Cl.6.1.2.1(a): deep beams may use specialist literature or Cl.6.9. 原有技能「Cl.6.9 於 2024 年加入」與官方一致；補足下列子條文與獨立修訂頁碼。[3]

- **Cl.6.9.1–6.9.2**, printed pp.-5- to -6- / [PDF pp.5–6](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e_amendment202404.pdf#page=5): non-flexural regions near supports/concentrated loads use an idealised pin-jointed truss. 壓桿與拉桿軸線夾角 `25° ≤ θ ≤ 60°`；由靜力平衡及桁架分析求力。Fig.6.21 **Nodal condition** 在 PDF p.6；Fig.6.22 **Static equilibrium of a strut-and-tie model** 在 PDF p.7。Verify the node dimensions and equilibrium, not only a strut angle.
- **Cl.6.9.3.1, Eq.6.74**, printed p.-7- / [PDF p.7](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e_amendment202404.pdf#page=7): `f_ce = 0.32 m f_cu`, where `m = sqrt(A2/A1) ≤ 2`. `A1` 是 loaded area；`A2` 是 load distribution area。Fig.6.23 在 printed p.-8- / PDF p.8，載有平面及側面分佈幾何。Use that geometry to justify confinement credit; an arbitrary area ratio is not a verified application.
- **Cl.6.9.3.2, Eqns 6.75–6.77**, printed p.-8- / [PDF p.8](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e_amendment202404.pdf#page=8): node `f_ce = 0.45 m f_cu` for C-C-C, `0.40 m f_cu` for C-C-T, `0.32 m f_cu` for C-T-T. 分類依承壓面／壓桿及錨固拉桿數目；Fig.6.24 **Classification of nodes** 在 printed p.-9- / PDF p.9。
- **Cl.6.9.3.3, Eqns 6.78–6.80**, printed p.-9- / [PDF p.9](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e_amendment202404.pdf#page=9): weaker bearing surface governs. `f_cb = 0.27 m f_cu` dry bearing; `0.40 m f_cu` bedded bearing; `0.80 m f_cu` cast-in steel bearing plate, with each plate dimension no more than 40% of the corresponding concrete dimension. 柔性墊層可採乾接與墊接之間值；不要以節點抗壓系數代替接觸承壓核算。
- **Cl.6.9.3.4(a), Eq.6.81**, printed p.-9- / PDF p.9: non-prestressed tie `F_tie = 0.87 f_y A_s`. **Cl.6.9.3.4(b)–(c)** 在 printed p.-10- / [PDF p.10](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e_amendment202404.pdf#page=10)：拉桿鋼筋均勻分佈於節點深度，鋼筋形心軸與模型拉桿軸重合。錨固按 Cl.8.4，由壓桿邊緣與承壓面相交處開始；直筋須伸越節點。Fig.6.25 **Anchorage of tie reinforcements** 在 printed p.-11- / PDF p.11。
- **Cl.6.9.3.5**, printed p.-11- / [PDF p.11](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e_amendment202404.pdf#page=11): orthogonal reinforcing grid evenly across each face; minimum percentage `0.25%`. Preserve the face/grid requirement as well as the number.

For a Cl.6.9 `CopSourceRef`, cite the April 2024 amendment URL and its PDF page, while retaining the full code title/edition plus amendment identity. 勿將修訂 p.7 填成基準 PDF p.7，亦勿憑推算新增「基準正文 p.101」定位。

## Eqns 6.40 / 6.41 — 平板柱接頭彎矩傳遞

**Cl.6.1.5.6(a)** starts at printed p.71 / [PDF p.85](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=85). Flat-slab punching follows Cl.6.1.5.7, with increased stresses under (b)/(c) for moment transfer. Eqns 6.40/6.41 modify effective shear demand; they do not define opening shadows or free-edge perimeter geometry.[2]

**Cl.6.1.5.6(b), Eq.6.40** is at printed p.72 / [PDF p.86](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=86):

`V_eff = V_t [1 + 1.5 M_t/(V_t x_sp)]`.

Use it for internal slab/column connections. `M_t` is design moment transmitted from slab to column at the connection; `V_t` is design shear transferred to the column; `x_sp` is the side length of the considered shear perimeter **parallel to the bending axis**. 依兩軸各自共存的彎矩／剪力獨立計算，取最不利核算。沒有計算時，`1.15 V_t` 的替代限於 braced structures、approximately equal spans，且 `V_t` 以柱旁所有板格同時承受最大設計荷載求得。Only equivalent-frame analysis based on pattern loads permits the stated 30% reduction of `M_t`.[2]

**Cl.6.1.5.6(c)** starts at printed p.72 / PDF p.86; **Eq.6.41** and its note are at printed p.73 / [PDF p.87](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=87):

`V_eff = V_t [1.25 + 1.5 M_t/(V_t x_sp)]`.

Use Eq.6.41 for an edge column when bending about an axis **perpendicular to the free edge**. At corner columns, and at edge columns for bending about an axis **parallel to the free edge**, the text gives `V_eff = 1.25 V_t`. Approximately equal spans permit the stated `1.4 V_t` alternative to Eq.6.41. 30% 的 `M_t` 減量同樣只限 equivalent-frame method 配合 patterned loads。勿以「所有邊柱／角柱均用 1.4」或固定同一軸向代替條文。[2]

**Cl.6.1.5.6(d)** is at printed p.73 / PDF p.87: assess column/column-head face perimeter using Eq.6.40 or Eq.6.41 as appropriate; maximum stress `≤ min(0.8 sqrt(f_cu), 7.0 N/mm²)`, already including `γ_m = 1.25`. **Cl.6.1.5.7(b)–(c), Eqns 6.42–6.43** share this page: `v_max = V/(u0 d)` at the loaded-area perimeter and `v = V/(u d)` at the outer effective perimeter. **Cl.6.1.5.7(f)**, printed p.74 / PDF p.88, starts checking `1.5d` from the loaded-area face.[2]

**Official diagram cross-reference discrepancy:** Fig.6.12, printed p.72 / PDF p.86, labels the internal-column arrow “Use equation 6.41” and the edge-column arrow “Use equation 6.42”; the adjacent prose actually assigns Eq.6.40 and Eq.6.41 respectively. Some `1.25 V_t` arrows also point to (b), whereas prose places this rule in (c). 按具體條文及公式編號記錄，不照搬該圖箭嘴引用；保留此原文不一致。The inspected 2022/2023/2024 schedules do not correct these labels.[2] [3] [4] [5]

## Fig.6.14 / Fig.6.15 — 孔洞與自由邊周長

**Cl.6.1.5.7(g)–(h)** is at printed p.75 / [PDF p.89](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=89). Both figures are at printed p.76 / [PDF p.90](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=90).[2]

**Fig.6.14, Shear perimeter of slabs with openings / Cl.(g):** for openings in slabs **and footings** at distance **less than `6d` from the edge of the concentrated load**, exclude the perimeter portion enclosed by radial projections from the **centroid of the loaded area** to the opening. `6d` 是受載區邊緣至孔洞的距離判斷；圖中以近孔洞邊至受載區近邊示意。形心只作徑向投影的起點，並非 `6d` 起點；亦非由外沖切周長起量。The literal trigger is `< 6d`, not `≤ 6d`; any conservative equality convention must be labelled as a project/model choice. For irregular openings, record how nearest edge-to-edge distance and bounding rays are constructed; the Code does not supply a general polygon algorithm.[2]

The single-hole exception is narrower than a generic “small opening” exemption: a **single hole adjacent to the column** may be ignored if its **greatest width** is less than `min(column side/4, slab depth/2)`. 保留 strict `<`、單孔及鄰柱條件。此處原文是 **slab depth**，不是前句的 **effective depth d**；勿默認兩者相同。[2]

**Fig.6.15, Shear perimeters with loads close to free edge / Cl.(h):** the drawing contains one loaded area near one free edge, **Perimeter a** extending to that edge and **Perimeter b** closing on the inner side; it marks `1.5d` from the loaded-area face to the far perimeter. 比較圖示兩個候選有效周長，取較短者；自由邊本身不是承受沖切剪力的閉合邊。條文說相同原則可用於 corner columns，但圖本身沒有另畫角柱圖。This is a free-edge/corner effective-length rule, not a figure of two overlapping loaded areas.[2]

Keep three operations separately traceable: Eq.6.40/6.41 for moment-transfer demand; Cl.(g)/Fig.6.14 for opening-related ineffective length; Cl.(h)/Fig.6.15 for free-edge candidates. 多個受載區、相鄰柱或孔洞投影重疊的合併／剪裁算法，是額外模型決定；Fig.6.15 沒有提供通用 loaded-area-overlap reduction。記錄重疊段去重及各自承受荷載的力學依據，勿將軟件算法命名為該圖原有公式。

## Foundations — 地基原題、版本及 RC 接口

Use the original title **Code of Practice for Foundations 2017 (2024 Edition)**, first issue April 2017, this revision October 2024. 封面 PDF p.1；foreword printed pp.i–ii / PDF pp.2–3；contents 的 shallow-foundation entries 在 printed p.iv / PDF p.5。官方 PDF 共 111 頁，正文以下偏移為 +8。2024 Edition 已整合 February 2021、July 2022、August 2023、June 2024 修訂；另外引用 **September 2025 Amendments, Appendix A to PNAP APP-18**。官方 BD index 的 **Structure** 分類列有此原題、2024 Edition PDF 及 September 2025 修訂。這是本參考採用的具名版本，並非「所有未來最新版本」承諾。[1] [6] [7]

- **Cl.4.1 / Cl.4.2.1–4.2.2(1)**, printed p.47 / [PDF p.55](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/FoundationCode2017.pdf#page=55): structural adequacy and allowable bearing/settlement requirements for shallow foundations. **Fig.4.1**, printed p.48 / PDF p.56, is the shallow-foundation design procedure flow chart.
- **Cl.4.2.2(2), Cl.4.3 and Cl.4.4.1**, printed p.49 / [PDF p.57](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/FoundationCode2017.pdf#page=57): testing triggers; RC structural design follows the Concrete CoP; stability follows Cl.2.5.4. Cl.4.4.1 的 total/differential settlement 句明確限 **pad footings not founded on rock**；有差異沉降時上部結構須承受相關彎矩及剪力。Cl.4.4.2–4.4.3 strip/raft provisions continue at printed p.50 / PDF p.58。[6]

**September 2025 actual scope**, printed pp.-2- to -6- / PDF pp.2–6: Item 1 changes the Cl.2.2.4 granular-soil `q_u` cap from 3000 to 4500 kPa only for foundations supporting buildings with basements on granular soil. Item 2 changes effective overburden depth for that case to `min(10 m, B_f)`, using minimum overburden around the basement perimeter and discounting removable overburden/utility voids. Item 3 changes Cl.2.3.1(4) modulus assumptions: absent more accurate data, granular-soil shallow foundations `E_s = N` MPa; qualifying rafts on granular soils derived from in-situ rock weathering with `N > 30` may use `1.5N`. Item 4 aligns Cl.4.2.2(2)(c) testing triggers; Item 5 adds **Land** to Table 7.2's title; Item 6 refines Cl.8.10 tension-test wording. 此修訂沒有新增混凝土 Eq.6.40/6.41、沖切周長或 Cl.6.9 規則。[7]

**Concrete Cl.6.7.1–6.7.2**, printed p.97 / [PDF p.111](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=111): rigid-base reaction assumptions; column/wall-face flexure section; no moment redistribution; design shear from algebraic ultimate loads on one side/outside the critical section. **Cl.6.7.2.4(b) literally says use Cl.6.1.5.6**, except no shear reinforcement when `v < v_c`; Cl.6.1.5.6(a) in turn refers to Cl.6.1.5.7. 地基的支承反力、共存彎矩及有效周長仍須按實際受力解釋，但不能宣稱官方一概排除 footing moment-transfer 規則。[2]

## Prior-reference reconciliation and implementation gaps — 舊摘要與待核實項目

Keep `cop-concrete-2013.md` and `cop-foundations-2017.md` unchanged as historical references. Their Cl.6.9 addition, foundation edition/URL and key page locators agree with the sources above. 原地基摘要 Cl.4.4.1 省略了 **not founded on rock**；2025 修訂摘要只列 Items 1–4，未涵蓋 Table 7.2／Cl.8.10。其「勿直接套用平板放大係數而無地基理由」是模型核對要求，並非 BD 禁用條文；保留 Cl.6.7.2.4(b) 的原文接口。[2] [6] [7]

No app implementation was inspected in this provenance-only task. 若 app/prior claim 使用「6d 由形心起量」、「Fig.6.15 是 loaded-area overlap」、「所有 edge/corner 均用 1.4」或將 Cl.6.9 引至未修訂基準 PDF，以上定位可直接指出來源差異；此處沒有斷言 app 實際存在這些錯誤。Solver sign conventions, coexistent biaxial cases, irregular/overlapping geometry, reinforcement anchorage, source metadata and print parity remain implementation/audit checks, not findings of this lookup.

Store only bibliographic links, short summaries and independently derived checks. 不附送、上載或重刊完整官方／第三方 PDF、整章文字或圖像。

## References

[1]: https://www.bd.gov.hk/en/resources/codes-and-references/codes-and-design-manuals/index.html "BD official codes index, Structure entries, visited 2026-12-09"
[2]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf "BD Code of Practice for Structural Use of Concrete 2013, 2020 Edition"
[3]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e_amendment202404.pdf "BD Concrete CoP April 2024 Amendments, Cl.6.9 and associated figures"
[4]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e_amendment202202.pdf "BD Concrete CoP February 2022 Amendments"
[5]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e_amendment202306.pdf "BD Concrete CoP June 2023 Amendments"
[6]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/FoundationCode2017.pdf "BD Code of Practice for Foundations 2017, 2024 Edition"
[7]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/FoundationCode2017_amendment202509.pdf "BD Foundations CoP September 2025 Amendments, Appendix A to PNAP APP-18"
