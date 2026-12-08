# 樓梯獨立數值審核 / Staircase independent numerical audit — v0.7.0

[開啟固定算例 / Open the fixed example](https://dicky818.github.io/hk-struct-viz/?example=stair-flight) 使用 [stair070.json](../../../src/data/stair070.json)，快照為 `{element:'staircase', inputs:…, stationRatio:0.25}`。本例是新增樓梯模型的獨立解析驗證，不是既有樓梯版本的前後差異比較，也不是完整樓梯設計合格證明。

作者：Manus AI。主要來源核對日期：2026-12-08。已實際讀取官方 Concrete 2013 與 DIL 2011 PDF，以下 PDF 頁數由封面起作為第 1 頁起算，與印刷頁碼分列。[2] [3] 官方索引當日列出 Concrete 2013 的 2020 Edition 及 February 2022、June 2023、April 2024 修訂；DIL 2011 為 2021 Edition。[1] 三份修訂文件已開啟核對，未修改本例的 6.6.1.1–6.6.2.1、Table 2.1、Eq.6.7–6.12 或9.3.1.1最低縱筋式。[4] [5] [6]

![固定算例實際 WebGL 視圖：青色為四分一跨切面，琥珀色為有效支承。](stair-flight-webgl.png)

*青色切面位於下端有效支承起計的水平 x = 0.900 m，與下文的 M、V、N 屬同一截面。*

## 固定幾何與支承 / Fixed geometry and supports

輸入為 12 個完全相同的踏級模組，每模組 rise=150 mm、going=300 mm。梯寬 B=1.2 m，垂直梯底的最小腰板厚度 t=200 mm；兩端支承水平闊度各150 mm。主筋 cover=25 mm，φ=12 mm，間距150 mm，fcu=35 MPa。面層恆載為水平投影面積上的1 kPa，使用者輸入的外加均布荷載為4 kPa，啟用自重。

模組範圍位於理想實體支承中心線之間，所以 C=12×0.300=3.6 m、H=12×0.150=1.8 m。這是幾何展示的模組數定義，**不宣稱是實際建築樓梯的 riser count**。模型沿縱向直跨，沒有平台或梯樑，亦沒有側牆支承與荷載扣減。下端為 pin，上端為只有垂直反力的 roller；沒有外加水平荷載，不產生拱效應水平推力。

坡度按指定 rise/going 固定，tanθ=0.5，cosθ=0.894427190999916，sinθ=0.447213595499958。有效深度 d=t−cover−φ/2=200−25−6=169 mm，按梯底法線方向量度。Concrete 6.6.1.4 要求截面深度採梯底法線方向最小厚度，而不是把 t 除以 cosθ 當截面厚度。[2]

## 有效跨度而非梯段斜長 / Effective horizontal span

Concrete 6.6.1.3（印頁96／PDF110）規定簡支、無梯樑樓梯採支承中心線水平距離或支承面淨距加有效深度，取較小者。[2]

```text
clear = C − (bL+bR)/2 = 3.6−(0.15+0.15)/2 = 3.45 m
Le = min(C, clear+d) = min(3.6, 3.45+0.169) = 3.6 m
offset = (C−Le)/2 = 0 m
slope length of effective beam = Le/cosθ = 4.024922359499621 m
```

Eq.6.70 位於同頁 6.6.1.2，適用於兩端與垂直跨度方向構件整體澆築的 monolithic staircase。它不是此 pin/roller 算例的跨度公式，不予套用。[2]

當另一分支控制，程式按支承闊度比例分配有效梁縮短量：下端 `offset=(C−Le)bL/(bL+bR)`，上端 `(C−Le)bR/(bL+bR)`，保留原 rise/going 坡度。本例等闊支承才簡化為各端 `(C−Le)/2`。這個座內定位方法是明示的模型假設，不是條文要求的實體支承位置改造。解析站點 x 由內移後的有效下端支承起算，範圍0至Le；實體水平座標為 offset+x。有效梁外側的小段不另加懸臂荷載，也不把整個 C 的荷載加到 Le 反力上。因此反力只對本例採用的有效梁荷載範圍平衡，不能解讀為整個實體樓梯的通用支承力。

## 水平投影荷載及局部內力 / Plan loading and local actions

Concrete 6.6.1.1（印頁96／PDF110）一般以樓梯平面面積均布設計極限荷載。[2] DIL Appendix A（印頁20／PDF24）列普通骨料鋼筋混凝土容重24.5 kN/m³。[3] 以下三角踏級填料體積是幾何推導，並非另引用不存在的 BD 自重公式。

```text
waist volume / plan area = t/cosθ
waist weight = 24.5×0.200/cosθ = 5.478366544874485 kPa
step triangle volume / plan area = rise/2 = 0.075 m
step weight = 24.5×0.075 = 1.837500000000000 kPa
self weight = 7.315866544874485 kPa
Gk = self weight + finishes = 8.315866544874485 kPa
w = (1.4Gk + 1.6qk)×1 m = 18.042213162824280 kN/m
```

1.4Gk+1.6qk 採 Concrete 2.3.2.1、Table 2.1 的 adverse dead/imposed gravity 組合（印頁11／PDF25）。[2] 主計算始終是 **1 m 帶**，w 不是1.2 m 整梯線荷載。沿斜向的垂直線荷載為 w cosθ=16.137446038646626 kN/m slope，因 dx=cosθ ds。不要把平面線荷載直接乘斜長，亦不要再將平面彎矩除以 cosθ。

對有效水平座標 x，基本靜力平衡推導為：

```text
R = w Le/2 = 32.475983693083705 kN per 1 m strip
M(x) = Rx − w x²/2; Mmax = w Le²/8 = 29.228385323775335 kNm per 1 m strip
vertical(x) = R − wx
Vlocal(x) = vertical(x) cosθ
Nlocal(x) = vertical(x) sinθ, positive compression
whole-flight reaction at each support = R×B = 38.971180431700446 kN
```

N 的正號代表壓力，負號代表拉力。雖然全局水平反力為零，垂直內力投影到斜向局部座標仍有 N；不可因此把所有站點的 N 設為零。彎矩以垂直力對水平力臂直接求得。全局 dM/dx=vertical，沿斜向 dM/ds=Vlocal；若繪圖採相反剪力號誌，須同時明示其號誌，不得把兩種座標導數混用。

預設站點 x/Le=0.25，x=0.9 m。獨立結果為 M=21.921288992831500 kNm/m、vertical=16.237991846541853 kN/m、Vlocal=14.523701434781966 kN/m、Nlocal=+7.261850717390983 kN/m。x/Le=0.75 的 M 相同，V 與 N 反號。兩端 M=0；下端 V=29.047402869563932、N=+14.523701434781966，上端兩者反號。跨中 M=Mmax、V=N=0。

## 樓梯用途荷載不是預設認證 / Occupancy load is not automatically certified

DIL 3.5.1／Table 3.9 的 **Class 8** 樓梯、平台和走廊列（續表印頁13／PDF17）規定 qk 與所通達樓面相同，但不低於3.0、不高於5.0 kPa；集中荷載 Qk 為4.5 kN。[3] 輸入4 kPa只是一個固定比較用假設，沒有提供所通達樓面用途，因此不能宣稱是「所有辦公樓梯的法定4 kPa」。Table 3.2 可用於辨別所通達樓面用途，但不是樓梯列的唯一依據。

3.5.2（印頁12／PDF16）要求 Qk 在平面上一個邊長50 mm正方形上施加，除非另有規定。樓梯列本身沒有附加屋頂腳註；前頁 Table 3.8 的 roof/canopy notes 不屬於 Table 3.9 樓梯列。3.1.3–3.1.6（印頁4／PDF8）要求 UDL 與 concentrated/line load **分開**考慮並取最不利效應，不是把4.5 kN自動疊加到本例的4 kPa。[3] 本版沒有集中荷載分析或局部分布核查，所以缺少這項設計驗證，不能給整體樓梯 compliance PASS。

## 僅跨中純彎單筋截面 / Midspan pure-bending singly reinforced section only

Concrete 6.6.2 引用梁與板的6.1.2、6.1.3建議。[2] 本例只在 V=N=0 的局部跨中展示單筋矩形彎曲，b=1000 mm、d=169 mm、fcu=35 MPa、假設主筋 fy=500 MPa且不作彎矩重分配。Eq.6.7、6.8、6.10–6.12（印頁47／PDF61）得到：

```text
K = M×10⁶/(b d² fcu) = 0.02923905757979196
K′ = 0.156; K<K′, singly reinforced branch
z = min[0.95d, d(0.5+√(0.25−K/0.9))] = 160.55 mm
xNA = (d−z)/0.45 = 18.777777777777814 mm
As required = M×10⁶/(0.87×500×z) = 418.5094388008941 mm²/m
As provided = π×12²/4×1000/150 = 753.9822368615504 mm²/m
```

另按板條文9.3.1.1(a)（印頁139／PDF153），fy=500 MPa的最低縱筋為0.13%混凝土截面面積，受拉筋乘 αmin=max[40 fcu^(2/3)/fy,1]。[2] 固定C35的αmin=1，所以Asmin=0.0013×1000×200=260 mm²/m；Asdesign=max[418.5094388008941,260]=418.5094388008941 mm²/m。此處核對的是沿梯段方向的最低面積，沒有聲稱完成兩方向鋼筋、一般次要橫筋不少於主筋20%或所有間距詳圖要求。

以上只能說明此局部純彎截面的 required/provided 和最低縱筋算術。截面有效深度採法線厚度，踏級混凝土不當作額外受壓腰板。As provided 大於 As design 只可得局部、條件式縱筋面積足夠，並不代表完整構件 PASS。本審核不涵蓋非跨中 N–M 相互作用、雙筋設計、分布或橫向鋼筋、保護層耐久要求、錨固搭接、剪力承載力、撓度、裂縫或振動，也不核查消防逃生或無障礙幾何。

6.6.2.1 的15%優惠只在梯段佔跨度至少60%時，增加依7.3.4算出的許可 span/effective-depth ratio（印頁96／PDF110）。[2] 本版沒有執行7.3.4的完整SLS算式，故不套用15%作為通過標準，亦不把它當抗彎承載力增益。

## 獨立預期值及回歸 / Independent expectations and regression

[stair_reference.py](stair_reference.py) 只使用 Python 標準函式庫，讀取固定輸入 JSON，沒有引入、呼叫、複製輸出或執行 TypeScript 引擎。計算採上述幾何、體積、平衡與截面式。其 [stair_reference_expected.json](stair_reference_expected.json) 保存完整預期精度，包括五個站點與各變體。執行 `python3 docs/audits/v0.7.0/stair_reference.py --write` 可重新生成預期值。

Width-only 變體把 B 改為2.4 m，所有1 m帶的荷載和 M/V/N 不變，整梯反力變為77.94236086340089 kN。自重關閉後腰板與踏級自重一同移除，預期JSON與引擎的 `waistWeightKPa`、`stepWeightKPa` 均代表**實際施加分量**，故OFF時兩者皆0，不是潛在名義重量。相同幾何的名義重量仍可從ON算例讀到5.478366544874485和1.8375 kPa，但OFF時不再施加。面層仍保留：Gk=1 kPa、w=7.8 kN/m、R=14.04 kN、Mmax=12.636 kNm/m；預設站點 M=9.477、V=6.27887888081941、N=3.139439440409705。

另一跨度分支把兩端支承闊度各改為300 mm，其餘不變：clear=3.3 m、Le=3.469 m、offset=0.0655 m、R=31.294218730918715 kN、Mmax=27.139911194389256 kNm/m、quarter x=0.86725 m。坡度仍0.5，荷載強度不變。Invalid-span 變體兩端支承闊度各4000 mm，clear<0，必須拒絕且不顯示可信數值。

不等支承變體取下端50 mm、上端1050 mm：clear=3.05 m、Le=3.219 m、下端offset=0.01731818181818183 m、上端有效支承X=3.236318181818182 m。按實體中心線界定承托區間，下端為[-0.025,+0.025] m，上端為[3.075,4.125] m；兩個有效支承皆在各自承托區內。不得把不等闊支承強制套成對稱內移。此變體R=29.038942085565676 kN、Mmax=23.369088643358978 kNm/m；反力仍只平衡有效Le。

[stairIndependent070.test.ts](../../../src/engine/__tests__/stairIndependent070.test.ts) 對固定值、width-only、自重開關、兩個有效跨度分支、不等支承座內定位、端點及跨中對稱、力投影與全局平衡、局部跨中純彎及最低縱筋、無效跨度與站點、主要來源頁碼和有限合格狀態作回歸。數值比較採緊於0.5%的容差；零量採絕對容差，不做除零相對誤差。這些是 independent numerical expectations，不是 ETABS/SAFE 或 HA 手冊 reproduction。沒有聲稱其他軟件已產生相符結果，也沒有虛構 pre-stair 比較。

2026-12-08 實際執行 `npx vitest run src/engine/__tests__/stairIndependent070.test.ts`：8項測試全部通過。獨立 Python 重新計算與保存的預期JSON逐項完全一致；`npx tsc -b --pretty false` 無錯誤。這是數值與軟件介面回歸結果，不是上述未評估設計項目的合格證明。

## References

[1]: https://www.bd.gov.hk/en/resources/codes-and-references/codes-and-design-manuals/index.html "Buildings Department codes and design manuals index, checked 2026-12-08"
[2]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf "Code of Practice for Structural Use of Concrete 2013, 2020 Edition"
[3]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/DIL2011e.pdf "Code of Practice for Dead and Imposed Loads 2011, 2021 Edition"
[4]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e_amendment202202.pdf "Concrete Code amendments February 2022"
[5]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e_amendment202306.pdf "Concrete Code amendments June 2023"
[6]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e_amendment202404.pdf "Concrete Code amendments April 2024"
