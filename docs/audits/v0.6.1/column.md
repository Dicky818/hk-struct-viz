# Column：C60 圓柱固定算例與 v0.6.0 → v0.6.1 抗剪修正

本輪以一組**完整、可匯入且實際執行過的固定輸入**覆核圓柱，不從包絡圖反推作用力。舊版抗剪顯示 PASS；新版本保守包絡抗剪 FAIL。同一 S1 的工程師確認作用組，附加抗剪為 PASS，但不能覆蓋包絡，也不代表同截面抗彎容量或整柱已獲獨立驗證。這是工程校核試件，不是聲稱取自已核實的現場工程或商用 FEA 案例。

完整資料在 [`src/data/audit061/column.json`](../../../src/data/audit061/column.json)，格式為 `{ "element": "column", "inputs": { ... } }`。唯一基準為 `COL-C60-S1`，活動及啟用工況均為此工況；指定截面 `S1`、柱頂 `z=3.000 m`。本文件記錄的是同一份 JSON 在凍結的 `v0.6.0` 版本 與工作樹修正引擎的實測值，並非測試函數自己產生的預期值。

## 固定輸入與作用來源

| 類別 | 固定值 |
|---|---|
| 截面 | circular，D=600 mm；非使用欄位 widthMm=depthMm=600 |
| 柱長及支承 | clearHeightM=3 m；braced；X/Y 頂、底均 Condition 1 |
| 材料 | fcu=60 MPa，主筋及箍筋 500B，fy=fyv=500 MPa |
| 鋼筋 | circBarCount=12，circBarDia=25 mm；12T25 均勻環向鋼筋 |
| 保護層 | coverMm=40 mm，至箍筋外表面 |
| 箍筋 | circular-links，linkDia=10 mm；critical/general spacing=100/200 mm |
| 模式 | ductilityMode=false，iterateKFactor=false；矩形配筋欄位 nx=ny=3、mainBarDia=cornerBarDia=25、useEnlargedCorners=false，圓柱不使用它們 |
| 工況設計作用 | N=+800 kN；Mx,top=−300，Mx,bottom=+100 kNm；My,top=My,bottom=0；Vx=0，Vy=−700 kN |
| 附加 S1 | enabled=true，verified=true；reuseCaseN=false；N=+800，Mx=−300，My=0，Vx=0，Vy=−700；sectionId=S1，sectionLabel=柱頂 z=3.000 m / Top station |

N 正值是受壓，M/V 保留正負號。局部截面採專案的 Mx↔Vy、My↔Vx 約定。以上均是直接輸入的**已分項 ULS 設計作用**，沒有再乘 1.4/1.6，也沒有反除分項系數去「重建」特徵荷載。未提供 Gk/Qk/Wk、梁柱節點作用或分佈荷載，故本輪不由 DIL 推造荷載來源、不證明整柱力圖平衡，也不把端部線性插值圖當作真實作用重建。S1 的確認是資料提供者對同時性的確認，不是獨立現場或 FEA 認證。

## 先需求，再截面、抗剪、狀態

### 1. 固定工況需求及長細分類

Table 6.11 的 braced 1/1 取 β=0.75。兩方向有效長度均為 0.75×3=2.25 m；le/D=2250/600=3.75<15，是短柱。因此 Madd,x=Madd,y=0，不涉及本輪未驗證的 K 迭代。

Mx 的大端幅值 M2=300，該端符號為負；另一端相對符號 M1=100×(−1)=−100 kNm。按引擎的端部候選程序，Mi=max[0.4(−100)+0.6(300), 0.4(300)]=max(140,120)=140 kNm。Mdesign,x 的候選為 300、140、−100，取 300，復原負號後為 **−300 kNm**。Y 向為 0。最小偏心距 min(0.05×600,20)=20 mm，N emin=16 kNm；X 的 300 已滿足至少一軸的最小偏心距，故沒有把 My 虛增至 16。前後引擎均輸出 Mdx=−300、Mdy=0、|Md|=300 kNm。條文定位：Cl.6.2.1.1(b)/(e)，印刷 pp.76–77 / PDF pp.90–91；Cl.6.2.1.2(d)，印刷 p.78 / PDF p.92；Eq.6.53，印刷 p.79 / PDF p.93。[1]

這個端部候選設計點仍是引擎的設計需求，不因此自動成為已核實同截面剪力作用組。包絡剪力必須走「未核實同截面」守衛；只有完整且確認的 S1 五元組才能走附加同截面抗剪。

### 2. 圓柱有效抗剪截面

Cl.6.2.1.4(e)(iii)(1)，Eq.6.58a，印刷 p.84 / PDF p.98，及 Fig.6.18a，印刷 p.85 / PDF p.99，明確給出圓柱定義；不以 D×(D−cover) 的矩形面積代替。[1]

\[
r=D/2=300\text{ mm},\quad r_s=300-40-10-25/2=237.5\text{ mm}
\]
\[
\sin\alpha=\frac{2r_s}{\pi r}=\frac{475}{300\pi},\quad \alpha=0.528212947333\text{ rad}
\]
\[
d=r(1+\sin\alpha)=451.197195937301\text{ mm}
\]
\[
b_vd=r^2(\pi/2+\alpha+\sin\alpha\cos\alpha)=228087.9531979477\text{ mm}^2
\]

用相同的有效深度定義推導等效寬度 bv,eq=(bvd)/d=505.517222295954 mm，供 Table 6.2 的最小箍筋面積計算。這個寬度是從規範面積及深度相除的推導量，不是規範另列的 D 值。

Ag=π(300)²=282743.3388230814 mm²；Asc=12×π(25)²/4=5890.486225480862 mm²。Cl.(iii)(3) 明確規定 Table 6.3 的 As 取一半總縱筋，故 As=2945.243112740431 mm²。Ag 的含鋼率為 2.083333333333%；N/(Ag fcu)=0.0471570201754。Table 6.3 的鋼筋參數則是 **100As/(bvd)=1.291275173215**，不能與 Ag 含鋼率互換。[1]

### 3. 必須先確認箍筋，再選尺寸因子及 vc

實配 Asv 是箍筋被剪面切兩次的面積：2×π(10)²/4=157.079632679490 mm²，符合 Eq.6.58b/c 下方註解。因現有输入没有箍筋區域選擇器，包絡及附加檢核均保守採較疏區：sv=max(100,200)=200 mm；不因 S1 標籤是柱頂便暗中切回 100 mm。[1]

Table 6.2 Note 2：vr=0.4(60/40)^(2/3)=0.524148278842 MPa，高強度上限為 C80。最小面積：

\[
A_{sv,min}=\frac{v_r b_{v,eq}s_v}{0.87f_{yv}}
=\frac{0.524148278842(505.517222295954)(200)}{435}
=121.823439996001\text{ mm}^2.
\]

157.079633≥121.823440，因此實配符合最小箍筋，才可取 Table 6.3 Note 2 的尺寸下限 1。未符合時只能用 0.67 下限。kd,raw=(400/451.197195937301)^0.25，於本例小於 1；kd=max(kd,raw,1)=1。這是本輪修正的**計算先後關係**，不是見到有箍筋便先假定 kd=1。

Table 6.3 Note 1 的 γm=1.25；Note 2 的鋼筋參數上限 3，≤0.15 取第一表列；Note 3 的 fcu 上限是 **80 MPa，不是 40 MPa**，且只對大於 C25 的強度使用提高因子。定位：印刷 pp.48–49 / PDF pp.62–63。[1]

\[
v_c=\frac{0.79}{1.25}(1.291275173215)^{1/3}(1)
(60/25)^{1/3}=\mathbf{0.921425922043}\text{ MPa}.
\]

本輪改為 Column 圓柱專用分支，不更改共用 hkcpMaterials helper。縱筋有效參與仍假設已延續／錨固至少 d；本輪沒有錨固輸入或獨立檢核，畫面及 trace 有明示此限制。

### 4. 剪力需求、同截面修正與上限分開

| 決策量 | 獨立值 |
|---|---:|
| |V|=hypot(0,−700) | 700 kN |
| v=700000/(bvd) | 3.068991545522 MPa |
| vmax=min(0.8√60,7) | 6.196773353932 MPa |
| 相同 S1 的 q=min[1,700×600/(300×1000)] | 1.000000 |
| S1 的 0.6(N/Ag)q | 1.697652726314 MPa |
| S1 的 vc′=vc+修正 | 2.619078648357 MPa |
| 未核實包絡所用 q | 0，受壓增益不獲採用 |
| 未核實包絡所用 vc′ | 0.921425922043 MPa |

Cl.6.2.1.4(e)(i) 指向 Cl.6.1.2.5(k)，Eq.6.22，印刷 p.51 / PDF p.65，要求考慮有利及不利組合，Vh/M 上限為 1；拉力取 N<0。S1 是單軸、對應剪力平面共線的已確認五元組，所以可用該修正。一般圓柱雙向 V/M 不共線時，本實作不宣稱 resultant Vh/M 已獨立驗證：省略受壓增益並 WARN。未核實包絡或 M=0 同樣不得取得受壓增益；拉力採 q=1 的保守折減界限並 WARN。若折減後負值，設計安全守衛取零；vmax 是獨立需求上限，不是把 vc′ 截至 vmax 的式子。[1]

Eq.6.23 是另有適用條件的 ULS 前防剪裂控制，本輪沒有其選項，故不應在一般剪力卡混入一個看似已檢核的參考數字，已移除舊展示。

### 5. 圓柱箍筋分界及判定

Cl.(iii)(2) 在圓柱明確以 **vc 取代 Table 6.2 的 vc+vr**；有適用的軸力修正時按 Cl.6.1.2.5(k) 替換 vc 為 vc′。0.5vc′<v<vc′ 是名義箍筋；v>vc′ 是設計抗剪箍筋。**不使用矩形受壓 M/N≤0.6h 豁免。** Eq.6.58b/c，印刷 p.85 / PDF p.99，是圓形箍／螺旋各自的式子。[1]

本例為 circular-links，兩種檢核均 v>vc′，使用：

\[
A_{sv,design}=\frac{2rs_v(v-v_c')}{0.87f_{yv}}.
\]

包絡：2(300)(200)(3.068991545522−0.921425922043)/435=**592.431896132121 mm²**。S1：2(300)(200)(3.068991545522−2.619078648357)/435=**124.113902666315 mm²**。本實作於設計分支保守保留名義最小面積，即 max(Amin,Adesign)；這是明示配筋策略，**不把 vr 加回圓柱分界**。低剪力分支不因此强加名義面積。

包絡 157.079633<592.431896，FAIL；S1 157.079633≥124.113903，PASS。由圓形箍應力式反解間距，上限分別為 53.028756116959 和 253.121736251909 mm；另合併名義面積反解及 Cl.6.1.2.5(d) 的 0.75d=338.397896952975 mm。Cl.(iii) 明確引用 Cl.6.1.2.5，所以此剪力間距要求有來源，不是無條件移植矩形豁免。柱的一般／延性配筋檢核仍獨立保留，不由 shear PASS 代替。[1]

螺旋分支保留 Eq.6.58c 的 (1−0.225sv/r) 分母；非正值直接 FAIL，不以 max(0.1,分母) 造出有限容量。此次主固定輸入是圓形箍；螺旋以原有 C80 及相關回歸分支覆核，不把另一個 preset 當作主固定資料。

## 舊版實測、獨立計算、修正後實测

| 輸出 | v0.6.0 實測 | 獨立新判定參考 | 修正引擎實測 |
|---|---:|---:|---:|
| d，mm | 451.197195937301 | 451.197195937301 | 451.197195937301 |
| bvd，mm² | 228087.9531979477 | 228087.9531979477 | 228087.9531979477 |
| vc，MPa | 0.781064212522 | 0.921425922043 | 0.921425922043 |
| 包絡修正後 vc′，MPa | 2.478716938836 | 0.921425922043，無受壓增益 | 0.921425922043 |
| sv 使用值，mm | 100，取 min | 200，取 max | 200 |
| 包絡 Asv,req，mm² | 81.417187129217 | 592.431896132121 | 592.431896132121 |
| Asv,prov，mm² | 157.079632679490 | 157.079632679490 | 157.079632679490 |
| 包絡 sv,req，mm | 192.931785312344 | 53.028756116959 | 53.028756116959 |
| 包絡抗剪 | PASS | FAIL | FAIL |
| S1 附加 vc′，MPa | 未實作、資料被忽略 | 2.619078648357 | 2.619078648357 |
| S1 附加 Asv,req，mm² | 未計算 | 124.113902666315 | 124.113902666315 |
| S1 附加抗剪 | 未檢核 | PASS，只屬此檢核 | PASS |
| 工況狀態 | PASS | 保守包絡應 FAIL | FAIL |
| overallStatus | WARN，因舊 helper blanket 警告 | 保守包絡應 FAIL | FAIL |
| 模型 |Mu|，kNm | 645.803787554764 | **本輪沒有獨立容量解** | 645.803787554764，未改 |
| 模型 DCR | 0.464537380829 | **本輪沒有獨立容量解** | 0.464537380829，未改 |

舊 vc 的低值可按舊程式重算：fcu,eff=min(60,40)=40，hasLinks=true 卻選錯尺寸下限 0.67，使 kd=(400/d)^0.25≈0.97034<1，故 vc=0.781064212522。它隨後未確認同截面便加 1.697652726314 MPa，再用 min(100,200)=100 mm 計算 Asv，得到 81.417187129217，造成抗剪 PASS。三個因素不可簡化成「只是 C40/C80 差異」；提高 vc 本身增加容量，而省略不成立的受壓增益與檢查疏箍區則使此例的保守包絡由 PASS 變 FAIL。

修正是**計算影響**，不是只改顯示。FAIL 是現有包絡資料不足以支持該配筋的保守判定，不等於獨立分析證明實體柱必然破壞。附加 S1 合格不能證明其他截面、剪力控制位置、抗彎或整柱穩定均合格。

## 可重跑的獨立 Python 核心

以下只用標準 math，沒有 import 被測引擎。執行後應得到上面列出的幾何、vc、兩個 Asv,req 及 vmax。

```python
import math
r = 300.0
rs = r - 40 - 10 - 25 / 2
alpha = math.asin(2 * rs / (math.pi * r))
d = r * (1 + math.sin(alpha))
bvd = r*r*(math.pi/2 + alpha + math.sin(alpha)*math.cos(alpha))
bv = bvd / d
Ag = math.pi*r*r
Asc = 12*math.pi*25**2/4
As = Asc/2
rho = min(3, max(.15, 100*As/bvd))
vr = .4*(60/40)**(2/3)
Asv = 2*math.pi*10**2/4
sv = 200
amin = vr*bv*sv/(.87*500)
kd = max(1 if Asv >= amin else .67, (400/d)**.25)
vc = .79/1.25*rho**(1/3)*kd*(60/25)**(1/3)
v = 700000/bvd
q = min(1, 700*600/(300*1000))
vc_section = vc + .6*800000/Ag*q
req_envelope = max(amin, 2*r*sv*max(0, v-vc)/435)
req_section = max(amin, 2*r*sv*max(0, v-vc_section)/435)
vmax = min(.8*math.sqrt(60), 7)
print(alpha, d, bvd, Ag, Asc, rho, amin, kd, vc, v, vc_section)
print(req_envelope, req_section, vmax)
```

## 實作範圍、回歸與仍未驗證之處

`src/engine/columnCircularShear.ts` 是新的 Column 專用分支；`columnSolver.ts` 只整合分支、同截面驗證與 trace／狀態。`ColumnActionWorkings` 和 `ColumnSameSectionShearEditor` 的畫面／列印說明已同步；沒有修改 App、共用材料 helper、其他構件、版本或路由。

新增固定輸入測試另覆核 C80/C100 上限、最小箍筋資格先於尺寸因子、0.5vc/vc 分界、較疏區、缺同截面或 M=0、不共線双向 V/M、正負號、拉力零下限、無效幾何、螺旋分母，以及非活動啟用工況不能被切換畫面隱藏。舊 C80 回歸的錯誤預期已由獨立 Python 公式更換：D800/16T32/T12-200 的 vc=1.080352538232 MPa；受壓未核實包絡不給增益，Asv,req=423.656048807492；N=−850 的保守拉力界限 vc′=0.065739776021，Asv,req=298.727354405308。不是僅把失敗測試改成引擎當前輸出。

執行 `./node_modules/.bin/vitest run src/engine/__tests__/column*.test.ts src/components/__tests__/column*.test.tsx`：10 檔、143 項通過。`./node_modules/.bin/tsc -b` 通過。主驗證分支為 circular-links，螺旋公式及 C80 舊回歸也通過；矩形既有測試保留。SSR 展示測試確認同一 S1 帶符號作用與附加結果在畫面及列印一致；本輪不聲稱已完成真實瀏覽器手機尺寸或發布後視覺檢查，交由整合驗收。

審核入口可選 **`col.shear.circular.geometry`** 自動展開，之後按 geometry → concrete → axial → links 覆核；主卡是 `col.shear`。S1 實測附加結果的最後卡是 **`col.shear.same-section.COL-C60-S1.links`**。輸出 trace 的 copSource.pdfPage 分別是 98、63、65、99，為官方 PDF 的一基頁數；sourcePages 保留印刷頁碼供共用頁面連結轉換。

容量 645.803787554764 kNm 及 DCR 0.464537380829 只是前後引擎觀察，**NOT independently verified**。本輪沒有重新證明 48 邊形等面積截面、離散鋼筋應力塊、需求射線求解的全域收斂／唯一性，也未增建同截面抗彎求解。沒有圍束增強、全柱非線性二階、節點剪力或完整錨固／延性實體配筋認證。既有 Nuz 公式算術 10037.388528219391 kN 可重算，但它不是這個方向的 N–M 容量證明。

September 2013 RC Manual 的 §5.3.3，印刷 pp.78–79 / PDF pp.82–83，說明其圓柱圖表採 36-bar 近似連續環；Appendix E.3 起於印刷 E-6 / PDF p.222，採其應力應變推導。這不是本試件 12 鋼筋、48 邊形、Fig.6.1 簡化應力塊引擎的同一模型，不能拿圖表說本輪容量已独立核實。Manual 是房委會網站提供的非權威次級資料，不能替代 BD 原文，亦不把它與 HKIE Handbook 混稱。[6]

2026-12-08 已核對 BD 現行索引，以及提供的 February 2022、June 2023、April 2024 修訂表；沒有替換本輪 Cl.6.2.1.4(e)(iii)/(iv) 或 Table 6.3 的項目。April 2024 的柱橫向細節仍須於實際延性設計核對，不等同本輪圓柱剪力公式已作全部配筋合規認證。[2] [3] [4] [5]

## References

[1]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf "BD Code of Practice for Structural Use of Concrete 2013, 2020 Edition"
[2]: https://www.bd.gov.hk/en/resources/codes-and-references/codes-and-design-manuals/index.html "BD current codes and design manuals index, checked 2026-12-08"
[3]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e_amendment202202.pdf "BD Concrete Code amendments, February 2022"
[4]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e_amendment202306.pdf "BD Concrete Code amendments, June 2023"
[5]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e_amendment202404.pdf "BD Concrete Code amendments, April 2024"
[6]: https://www.housingauthority.gov.hk/common/pdf/business-partnerships/resources/concrete.pdf "Manual for Design and Detailing of Reinforced Concrete to the Code of Practice for Structural Use of Concrete 2013, September 2013, HA website, secondary source"
