# D3-PF｜PF1-valid → null → restored

**draft only；人工具名覆核 0/3。** 完整 PF1 的服務承壓與五項極限結構局部校核通過；將 `soilBearingKPa` 明確設為 `null` 後 `blocked=true`、`slsBearing=BLOCKED`，全部已評估結構校核亦轉為 BLOCKED。還原250 kPa後，原始 result 完整重現。另有缺欄遷移差異：省略 qa 時 parser 補250 kPa而仍 PASS，保持 open。本票按 [repo 單輪驗收表](../../../../skills/rc-element-refinement/templates/refinement-ticket.md) 草擬。

## 問題、位置及工程邊界

矩形單柱 RC 基腳，假設足夠剛性、同心受壓、全底接觸。平面中心為 O，X／Y 各沿2.4 m邊；柱面450 mm。輸入正 N 向下，土反力向上。產品 `Mx` 表示沿 X 變化的土壓作用，`My` 表示沿 Y 變化；本例兩者均為零，未測慣常右手坐標軸彎矩命名的轉換。

SLS 為未分項柱荷載900 kN，連基腳自重及回填土作 gross bearing。ULS 為已分項柱荷載1320 kN，使用 net upward reaction 做 RC 校核；它是完整指定輸入，不從SLS除／乘一個單一係數反推。不得用 qa250 kPa代替極限反力，亦不得把SLS gross壓力當ULS彎矩的反力。

本 synthetic 算例的 qa250 kPa、土重18 kN/m³均為明示假設，沒有 GI／土類證據。原 PF1 default 的字串曾宣稱「GI Verified」；本 fixture 改為 synthetic-only note，數值維持原 PF1，沒有假造岩土驗證。沉降及滑動／傾覆未評估，不能作整個地基工程合格結論。

## 固定版本及完整可載入 JSON

actual HEAD `e657cf9bc1bba714058313c9f5b15bc4f438aa3e`；D2 `976d9cc43f987ce139d0b2a602d8bd026c7c6341`；產品基線 `5efa71b9a3e90575374740369bba9a6964091b3f`。solver／types／store／utils與兩基線完全相同。source-tree SHA-256 `12ce8bf1f4a75e2bafab7b3a52a51c5be58874831131d81883e7625f71be3a6c`。

| 實際讀取檔案 | SHA-256 |
|---|---|
| `src/engine/padFootingSolver.ts` | `4c28fac1c811ab13a2509c2346ba389ed8b38f6284f22c6efe1eeb1c14179eca` |
| `src/store/usePadFootingStore.ts` | `837b2c38736b1d456f2819176ec744ebf807dd31d40f3e22cd5e8f8bea0382b0` |
| `src/utils/elementTransfer.ts` | `581dc9b2f81e8a2e2fecaef8b5454c7ec32b964459ef9a2b16207ebb2a4d8357` |

| 階段 | 可載入 JSON | 完整檔案 SHA-256 |
|---|---|---|
| 完整輸入 | [PF1-valid](fixtures/PF1-valid.hkstruct.json) | `9f98d043de2f37521e407c0511af6c200d6416a8c004cc8f51d2fe2af2d33bf8` |
| 只將 qa 設 null | [PF1-null](fixtures/PF1-null.hkstruct.json) | `3070e5e045e9c4e2cccf9d99986cfb518f021ac36ccaebb810fd51450b00dc4f` |
| 還原250 kPa | [PF1-restored](fixtures/PF1-restored.hkstruct.json) | `bbf9f5f52309bfc8d63f520ba4b402629f69973b815104543d3fcebc6ab8fdcb` |

三檔為 `app=HKStructViz`、`schemaVersion=2.0.0`、**`element=pad-footing`**、`inputs={完整欄位}`。不能用 `element=slab` 或只有 `lxM` 的裸字典，否則主 router 的 fallback 會送往 slab。`parsePadFootingProject` 雖接受 nested 或裸 object，但主 WebApp 路由須有正確 element。

核對實作：`importElementJsonPayload` 的 pad-footing分支 → `parsePadFootingProject` → `usePadFootingStore.setInputs`。parser先複製DEFAULT再覆蓋inputs，所以省略會補預設，明確null會保留。本輪逐次經真實router及同一store匯入valid→null→restored，逐個原fixture欄位完全吻合。

完整幾何：Lx=Ly=2.4 m、h=550 mm、cx=cy=450 mm、cover50 mm、回填深0.4 m。C35／500B、底層X T16@150、上層Y T16@150。`soilBearingBasis=gross`、`includeOverburdenInSls=true`；兩組SLS／ULS彎矩皆0。cracked uplift及stability開關明確false，水平力明確0。摩擦0.45及FOS2／1.5僅存為停用選項，不宣稱已作穩定分析。沒有project node來源。

## 條文及方法來源

RC：《Code of Practice for Structural Use of Concrete 2013 (2020 Edition)》，連2022-02／2023-06／2024-04修訂。地基：《Code of Practice for Foundations 2017 (2024 Edition)》，另列2025-09修訂。自重：《Code of Practice for Dead and Imposed Loads 2011 (2021 Edition)》。本輪讀取官方本地PDF指定頁，依[D2定位](../../../../skills/hk-bd-cop-structural/references/d2-transfer-locators.md)。2025地基修訂的granular soil／basement等特定改動沒有提供本synthetic qa的真實岩土依據。

| 步驟 | 條文／式／表 | 印刷／PDF頁 | 條件 |
|---|---|---|---|
| 地基承壓及沉降 | Foundations Cl.4.1、4.2.2(1) | 47／55 | 土上淺基礎；qa須有真實依據 |
| RC及穩定接口 | Foundations Cl.4.3、4.4.1 | 49／57 | 4.4.1沉降句限非岩上pad footings |
| RC密度 | DIL Appendix A | 20／24 | 24.5 kN/m³；土18為本例輸入，非表值 |
| 同心剛性反力、柱面截面 | Concrete Cl.6.7.1.1(a)、6.7.1.2 | 97／111 | 足夠剛性、均勻接觸 |
| 彎矩與鋼筋分佈 | Cl.6.7.2.1–6.7.2.2 | 97／111 | 截面一側全部極限作用；無彎矩重分配 |
| 簡化抗彎 | Cl.6.1.2.4(c)、Eq.6.7–6.12 | 47／61 | C35；K′=0.156；z≤0.95d |
| 最低拉筋 | Table9.1及Note2 | 136／150 | 500B、0.13%×αmin，按bh |
| 全寬剪力 | Cl.6.7.2.3–6.7.2.4(a)；6.1.3.5(a)、Eq.6.35 | 97／111；60／74 | 本例取柱面外d；完整單向剪力接口 |
| 無箍筋vc | Table6.3 Notes2–3 | 49／63 | 受拉筋有效且有足夠延伸／錨固；深度因子floor0.67，強度cap80 |
| 沖切接口 | Cl.6.7.2.4(b)→6.1.5.6→6.1.5.7 | 97／111；71–75／85–89 | 非偏心本例；不能聲稱BD禁用moment-transfer接口 |
| 柱面／外周長應力 | Eq.6.42／6.43，Cl.6.1.5.7(b)–(c) | 73／87 | face用u0，outer用u1，分開標示 |
| 1.5d周長 | Cl.6.1.5.7(f) | 74／88 | 周長全部在基腳內 |

SLS均佈承壓、懸挑積分及反力抵消是力學推導；守則的上述接口不是每一條代入的專屬式號。實際GI、鋼筋延伸／錨固、地基剛性證據未提供，故下列vc為有條件的獨立計算值，不能轉作已簽核設計。

## 先封存獨立預期及允差

[freeze-independent.py](freeze-independent.py) 不呼叫產品getFy、computeTable63VcMPa、solver或parser，先在15:53:10 HKT封存，15:54:16 HKT才執行solver。expected SHA-256 `35dd38b638448dd9306a3e8e76fdfeb064049ce423f666329bffccc9524f4669`；規範化摘要SHA-256 `80aeec18d079049923d054342f8c3b9b501a728e0c11fc0965e1782e1b68d0d2`。完整原始值見[expected.json](expected.json)，摘要方法見[seal](expectation-seal.json)及TB票。

預先允差：荷載±1e-4 kN，彎矩±1e-4 kN·m，壓力±1e-6 kPa，應力±1e-8 MPa，長度±1e-6 mm，As±1e-5 mm²，無量綱±1e-9。離散狀態及null完全相同；數值允差不改合格界線。

## 服務荷載：gross承壓

`A=2.4×2.4=5.76 m²`。`qSW=24.5×550/1000=13.475 kPa`。`qsoil=18×0.4=7.2 kPa`。`Nbase=900+(13.475+7.2)×5.76=1019.088 kN`。均佈 `qgross=Nbase/A=176.925 kPa`；四角完全相同，積分為1019.088 kN。未取整浮點預期176.92499999999998 kPa，與solver允差內相同。

gross比較：`176.925/250=0.7077`，局部承壓PASS。`qnet,SLS=176.925−18×(0.55+0.4)=159.825 kPa`僅作另一basis的診斷，本fixture仍選gross，不能把它拿去與gross qa混比。

## 極限荷載：net反力與柱面抗彎

`pU=1320/5.76=229.16666666666669 kPa`。ULS外側反力與自重／回填向下作用在此均勻模型中抵消，採net柱作用；不能再額外加SLS自重一次。`a=(2.4−0.45)/2=0.975 m`。全寬柱面彎矩 `M=2.4×pU×a²/2=261.421875 kN·m`，X／Y相同；每方向的鋼筋有效高度不同。

`dx=550−50−16/2=492 mm`。`dy=550−50−16−16/2=476 mm`。`davg=484 mm`。`As,prov=(π×16²/4)×1000/150×2.4=3216.9908772759477 mm²`；這是fixture配置，實際佈置及錨固待覆核。αmin取max候選後為1，故 `As,min=0.0013×2400×550=1716 mm²`。

| 柱面方向／量 | X獨立預期 | Y獨立預期 | 單位 |
|---|---:|---:|---|
| K=`M×10⁶/(35×2400×d²)` | 0.012856786546415117 | 0.013735634747596518 | — |
| z=`min(0.95d,d[0.5+√(0.25−K/0.9)])` | 467.4 | 452.2 | mm |
| As,req=`M×10⁶/(0.87×500×z)` | 1285.7719888451154 | 1328.9912153609175 | mm² |
| As,gov=`max(req,min)` | 1716 | 1716 | mm² |
| As,gov／As,prov | 0.5334177389564305 | 0.5334177389564305 | —，局部PASS |

## 柱面外d全寬剪力及1.5d沖切

全寬剪力 `V=2.4×pU×(a−d/1000)`。`v=V×1000/(2400×d)` MPa。受拉鋼筋比 `ρ%=100As/(2400d)`；X=0.2724416393357002%，Y=0.2815993414982447%，均在0.15至3.0之間。未觸發Table6.3首行／上限的選擇。

有條件無箍筋抗力：`vc=(0.79/1.25)×ρ%^(1/3)×max[(400/d)^(1/4),0.67]×(35/25)^(1/3)`。不採有最低箍筋才可用的深度floor1.0。

| 項目 | X | Y | 單位 |
|---|---:|---:|---|
| 全寬V | 265.65 | 274.45 | kN |
| 設計v | 0.22497459349593496 | 0.24023984593837536 | MPa |
| vc | 0.4352191274613299 | 0.4436940057176948 | MPa |
| v／vc | 0.5169225783072331 | 0.5414538912910863 | —，局部PASS |

柱面 `u0=4×450=1800 mm`，`vface=1320×1000/(1800×484)=1.5151515151515151 MPa`，小於 `min(0.8√35,7)=4.732863826479693 MPa`。

`u1=1800+12×484=7608 mm`。半寬 `450/2+1.5×484=951 mm`，小於基腳半寬1200 mm，完整周長在內。`Ainside=(0.45+3×0.484)²=3.6176039999999996 m²`。`Vp=1320−pU×Ainside=490.96575000000007 kN`。`v1=Vp×1000/(7608×484)=0.13333228778319475 MPa`。

本例沖切配筋比採X／Y幾何平均，為數值模型選擇，須在實際設計核對有效雙向筋。獨立按該明示假設算 `vc,p=0.43942112762781976 MPa`、`v1/vc,p=0.30342712127425137`，局部PASS。無偏心、孔洞或越界，未藉此驗證那些分支。

## null封鎖、還原與實際結果

[solver-comparison.json](solver-comparison.json) 的valid85/85、null58/58、restored86/86，合共229/229，包括真實import欄位與整份restoredResultExact。原預期及允差無改動。

Given同一store載入valid → When明確qa=null → Then parser保持null，solver `blocked=true`，`allowableKPa=null`、`utilization=null`、reason=`MISSING_SOIL_PROVENANCE`。服務承壓與五項結構verdict全部BLOCKED，不保留上一筆PASS；settlement／slidingOverturning仍NOT_ASSESSED。

null結果仍保留可計算的診斷幾何、gross壓力、柱面M及部分沖切需求。單向剪力分支回報shearKN=0且BLOCKED。這不是把qa默認為0；不得在UI／A4將診斷數字呈現為新合格計算。When還原250 → Then全部原始result與valid逐欄深比較完全相同。

此為Node router→store→solver整合重播；未做畫面清除舊卡、改數→儲存→重開、原生A4或手機。D5必須在`pf.sls.bearing`指定行確認BLOCKED與missing qa，不能只搜尋全文BLOCKED。基腳solver没有overallStatus欄位；工程整體範圍為NOT_ASSESSED，不能自行補出global PASS。

## 差異、限制及下一輪

`D3-PF-IMPORT-01`（實測open）：在完整valid記憶體副本**刪掉**soilBearingKPa，真實parser補250；原solver blocked=false、slsBearing=PASS。封存診斷的預期為缺欄不可捏造土力依據／須BLOCKED。這個額外診斷不算null指定案例失敗，也不能因指定案例全吻合而掩蓋。runner因此退出1，raw結果及退出碼保留。

`D3-PF-THRESHOLD-01`（靜態發現open）：`padFootingSolver.ts:669,783,796,819`仍存在`1+1e-6`比率或`limit+1e-6 MPa`判斷。PF1離界線甚遠，未測門檻附近反例；需另行凍結below／exact／above並按D4檢出原因驗證。此項不是本輪新宣稱的實測假PASS。

`D3-PROV-01`：pf.sls.bearing將Cl.4.2／4.4.1合引PDF55，而4.4.1實在57；抗彎行Table9.1實在150，非111；punching行以Eq.6.42合引所有剪力，但outer stress應Eq.6.43／PDF87，非只111。本票逐步補齊，產品未改。

`calculationImpact=none`：只記證據與範本。qa真實GI、剛性接觸、實配／錨固、沉降、穩定及歷史計算書處置須由具名工程師安排；欠缺者未作工程放行。本輪不關閉既有D2-SLAB-01。

## 具名覆核及放行

| 角色 | 姓名 | 相同輸入獨立重算證據／日期 | 簽核 |
|---|---|---|---|
| 工程負責人 | 未指定 | 未提供 | 未簽 |
| 獨立工程覆核者 | 未指定 | 未提供 | 未簽 |
| QA／發布負責人 | 未指定 | 未提供 | 未簽 |

草擬及自動證據準備：Manus AI。人工簽核 **0/3**；只供D4／D5準備，不達正式D3出場。
