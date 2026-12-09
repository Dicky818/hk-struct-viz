#!/usr/bin/env python3
import json,math,pathlib
D=pathlib.Path(__file__).resolve().parent
O=json.loads((D/'oracle-results.json').read_text()); M=json.loads((D/'manifest.json').read_text())
f=lambda x: f'{x:.6f}'
text='''# 轉換板獨立覆核 / Independent transfer plate checker — v0.15.1

**立即暫停依賴 Transfer Plate 的 PASS 作設計或簽發計算書。** TP07 明確輸入柱板傳遞彎矩，柱面獨立驗算 FAIL，求解器仍給整體 PASS，已構成 protective hold。TP03 是每面配筋分母採整個gross section的保守假設界限反例；不單憑它斷言確定規範FAIL。這是凍結版本審核，沒有更改生產碼、提交或瀏覽器測試。

## 凍結版本及交付檔 / Frozen build and import files

版本為 0.15.1，Git SHA `7377333ac3e3ece53b9acd77e1cb4e498b469531`。開始及結束 `git status --short` 均無輸出。本審核以 Manus AI 作獨立 checker；Engineering Lead、Developer、QA Lead、Release Owner 的具名簽署未由任務提供，不能代填。部署 URL 未在此子任務提供，故沒有作部署一致性認證。

10 個 `.hkstruct.json` 全部為真正的 `element: slab`、`schemaVersion: 2.0.0` 完整專案匯入格式，每個均包含所有 SlabInputs 欄位。實際 `importElementJsonPayload` 及 `useSlabStore.setInputs` 已在 Node 執行，10/10 回傳成功、active element=slab、輸入逐欄相符。這不是 browser save/reopen/print 證據。`.solver.json` 是經實際匯入器後由凍結 `analyzeSlab` 產生並序列化的原始求解器 JSON，不是把 oracle 數字冒充 solver export，也不是 UI 下載。

Project 工作區的 `ProjectModelState` 只有單向 slab→beam→column 的重力鏈，沒有 transfer plate、上柱或多支點板模型。故不製造假的 `element: project` JSON。這批「project import」檔應在應用全域 Import 開啟，會進入 Slab 工作區。`manifest.json` 為機讀清單。`oracle.py` 先建立獨立預期及匯入檔，再執行 `solver.ts`。`build_report.py` 只排版已凍結結果，沒有求解工程預期。

重跑指令在本目錄執行：

```bash
npx -y tsx solver.ts --seed
python3 oracle.py
npx -y tsx solver.ts > solver-run.log
python3 build_report.py
python3 verify.py
```

## 條文、印刷頁及 PDF 頁 / Primary clauses and page provenance

BD 網站現列《Code of Practice for Structural Use of Concrete 2013, 2020 Edition》及 2022年2月、2023年6月、2024年4月三份修訂。已讀官方 index、base PDF 及 April 2024 PDF，並核對 `/tmp/hk_cop` 本地原文；hash 記錄於 `source-sha256.txt`。[1] [2] [3]

1. 荷載 Table 2.1、Cl.2.3.2.1：印刷 p.11 / PDF p.25，重力不利作用為 1.4Gk+1.6Qk。本算例只選 gravity combination；未把其當作全部 lateral/pattern combinations 的包絡。[2]
2. Transfer structures Cl.5.5：印刷 pp.43–44 / PDF pp.57–58，要求施工序列、施工荷載、支承軸縮差、上下構件剛度、撓度及側移等。Hs/700 是側向相對位移限值；不是 L/250 的板豎向撓度限值。[2]
3. 混凝土剪力 Table 6.3 及 Notes 1–3：印刷 p.49 / PDF p.63。無合資格最少箍筋的深度係數最低 0.67；只有已提供合資格最少箍筋才可採 1.0。fcu 增強用 min(fcu,80)。本 oracle 使用有錨固延續的實配受拉鋼筋作條件；此延續不是匯入器能驗證的事實。[2]
4. Solid slab concentrated loads Cl.6.1.3.6：印刷 p.60 / PDF p.74，可用 Cl.6.1.5.7。純上柱集中向下作用應先用其 V；不是自動借用 flat-slab internal-column 1.15 倍。[2]
5. Flat slab analysis Cl.6.1.5.2：印刷 pp.65–66 / PDF pp.79–80。Table 6.10 在印刷 p.68 / PDF p.82，負彎矩柱帶/跨中帶 75/25，正彎矩 55/45；不是求解器任意 55% hogging、45% sagging、再用65% transfer band 的普遍依據。集中上柱及大轉換深度沒有被這些分配系數自動驗證。[2]
6. Moment transfer Cl.6.1.5.6(b)、Eq.6.40：印刷 p.72 / PDF p.86，Veff=Vt+1.5Mt/xsp，須兩軸分別驗算。1.15Vt 限於 braced、約等跨、鄰板最大設計荷載等條件。Edge/corner Cl.6.1.5.6(c)、Eq.6.41：印刷 pp.72–73 / PDF pp.86–87；角柱1.25，邊柱視方向可1.25或按式6.41，等跨替代值1.4。柱面上限 Cl.6.1.5.6(d)：印刷 p.73 / PDF p.87。[2]
7. Concentrated-load punching Cl.6.1.5.7(a)–(e)、Eq.6.42–6.43：印刷 p.73 / PDF p.87，V/(u0d) 及 V/(ud)，柱面上限 min(0.8√fcu,7)。矩形周界是容許的簡化，並非一定是完整內柱周界。[2]
8. Links Eq.6.44–6.45、Cl.6.1.5.7(e)–(f)：印刷 p.74 / PDF p.88；先1.5d，超過vc後至少兩圈，第一圈約0.5d且不少於40%需求、圈距≤0.75d、圈內間距≤1.5d，且錨固於至少一層受拉筋。Fig.6.13 在印刷 p.75 / PDF p.89。只算需求面積而沒有實配圈及外圈驗算，不能給 links-provided 的 PASS。[2]
9. Opening Cl.6.1.5.7(g)、free edge Cl.6.1.5.7(h)：印刷 p.75 / PDF p.89；Fig.6.14、Fig.6.15：印刷 p.76 / PDF p.90。6d 內孔洞的放射投影段失效；靠自由邊須取圖中兩周界較小者，同原則可用角柱。沒有在這些條文找到「任意重疊的上／下柱載荷區仍可各自全內柱獨立算」的許可。重疊控制截面的受力須重新做自由體平衡，不能編造一條 BD overlap formula。[2]
10. April 2024 Cl.6.9.1–6.9.2：修訂印刷/PDF pp.5–6；角度25°–60°是 shall，不是任意 warning。節點由平衡及塑性應力狀態定尺寸，見Fig.6.21–6.22，修訂pp.6–7。[3]
11. Eq.6.74 strut strength=0.32m fcu：修訂印刷/PDF p.7，m=√(A2/A1)≤2。節點Eq.6.75–6.77：修訂p.8，CCC=0.45mfcu、CCT=0.40mfcu、CTT=0.32mfcu。承壓Eq.6.78–6.80及tie Eq.6.81：修訂p.9。乾接觸0.27mfcu、bedded0.40mfcu；未有 bearing joint 資料，不能自動假定bedded。[3]
12. Tie arrangement/anchorage Cl.6.9.3.4(b)–(c)：修訂p.10；最低配筋 Cl.6.9.3.5及Fig.6.25：修訂p.11。原文是「An orthogonal grid of reinforcing bars shall be placed evenly across each face of the section. The minimum percentage of reinforcement is 0.25%.」它明確要求每面grid，但該段沒有明列百分率分母及兩面分配算式。本checker採每面每方向0.0025bh作保守條件假設，需Engineering Lead核定；不能僅由這句便斷言總配筋0.25%必須重複在每面。求解器上下相加也須公開其工程解釋與face分配guard。[3]

September 2013《Manual for Design and Detailing ...》是 HA 網站提供的次要說明，不是 BD amendment。Worked Example 4.4 起於印刷p.62 / PDFp.66；剪力步驟及Example4.5在印刷pp.66–67 / PDFpp.70–71。其1.5d內柱周界、逐項數字代入及links實配步驟，是本報告的排版風格；不是把薄板例的系數或受力直接移植成厚轉換板模型。[4]

## 確定整體 false PASS 與條件界限 / Definitive false PASS and conditional boundaries

**TP03-min-face-below**：h=2200mm；若按每面0.0025bh保守假設，頂面需5500mm²/m。實配5499.45mm²/m，top/required=0.9999，所以是假設下局部FAIL，而非已確定Cl.6.9.3.5違反。求解器把頂面與底面10723.302924mm²/m相加，得到總率0.7373979%，`stmMinSteelOk=true`。upper、lower、punching、transfer、deflection、cracking和overall全部PASS。TP02只有頂筋間距不同，實配5500.55mm²/m，ratio=1.0001，是同一保守假設的另一側。這裡0.9999是實配/所需，不是demand/capacity；不能把兩者的PASS方向倒轉。這對案例保留作工程解釋待核定，不能拿它作確定false PASS數目。

**TP07-exact-moment**：Mt=50000kNm，柱面xsp=1.2m。Eq.6.40給Veff=80862.857600kN，vface=8.110943MPa，超過5.656854MPa，局部FAIL。求解器仍用固定1.15、輸出`punching.Mt_kNm=0`，所有局部和overall均PASS。這是JSON匯入接受未支援輸入且沒有fail-closed的確定false PASS，不是已支援Transfer UI範圍內的滑桿算例。`SlabParamSidebar.tsx` lines591–600的flat-slab Mt editor最大800kNm；50000kNm超出該範圍，而且該控制不在Transfer tab顯示。本任務沒有瀏覽器操作，也沒有聲稱Transfer tab可輸入此值。正確處理可為拒絕/明確BLOCKED unsupported input，或有完整物理模型的支持；靜默忽略卻PASS不可接受。這個JSON入口缺陷不靠重新分配反力來製造反例。

**TP09/TP10**：以12m內柱重複格的上柱2000mm方形集中載荷，將「上柱向下+周界內同向面荷載」的1.5d stress/vc鎖在0.9999及1.0001。求解器的上柱局部均PASS。兩者overall均FAIL，因下柱/STM/抗彎等其他項控制；不能誇大成整體false PASS。這對專門揭露上柱局部漏算同向面荷載。條文的no-links語句有less-than/does-not-exceed兩種表述，故測試刻意避開恰好1.0，原始比較不能被顯示四捨五入改掉。[2]

## 周界、載荷面積及重疊 / Perimeters, signed cut loads and overlap

以矩形載荷cx×cy及a=1.5d作幾何推導。完整內柱u1=2(cx+cy)+8a；flush-edge（自由邊沿Y，X方向向板內）u1=2cx+cy+4a；flush-corner u1=cx+cy+2a。face u0依次為2(cx+cy)、2cx+cy、cx+cy。對有邊距s而非flush的柱，必須把可終止自由邊的候選與完整周界比較，依Fig.6.15取較小；本算例不把flush公式普遍套給任意s。[2]

TP04 d=2077mm，cx=cy=1200mm。角柱u0=2400mm，u1=8631mm；求解器仍採4800及29724mm。TP05邊柱u0=3600mm，u1=16062mm；求解器仍採4800及29724mm。beta放大不能補回缺失的自由邊截斷。

上柱控制截面以向下為正，Vcut=Nup+wAinside−ΣRinside。下柱以向上反力為正，Vcut=Rlow−wAinside−ΣNup,inside。這是自由體平衡，並非本checker發明的規範承載力式。面積扣減只適用相反方向已包括於支承反力的面荷載；同向上柱集中作用附近的向下面荷載須相加。face驗算集中作用及moment transfer另依6.1.5.6(d)/6.1.5.7(b)處理。area load只算一次；不能先從R扣後又從βR再扣。[2]

Manual例4.4先用1.15Vt再扣wA，而本oracle先以未放大平衡剪力扣wA再作moment treatment，兩者不是同一數字鏈。Manual的beta是近似moment allowance，扣載是否同時放大須跟所選分析模型一併釐清。本報告保留方法差異，沒有把Manual字句變成無條件的transfer-plate code formula。[4]

TP01是可手算的「重複內柱trib cell」參考，而不是畫面的孤立四角柱板。畫面按gross8.4m、下柱1200mm，支承中心在±3.6m；對中央上柱四個支承，對稱反力=(Nup+wA)/4=4590.714400kN。引擎的`V_lower_ULS_kN=18362.857600`是每支承都分配完整cell荷載的內柱借用假設，不能說成3D畫面的四柱反力。若將該反力施加四次，總反力73451.430400kN，為畫面總重的4倍。

TP04/05的raw oracle仍列「只扣UDL、尚未扣入上柱作用」的條件算術，但**lower local acceptance標為NOT_ASSESSED_OVERLAPPING_LOADED_FOOTPRINT**。角柱方形控制區伸至x=y=4.3155m，中央上柱載荷面3.75–4.65m被部分截入，不能假定Nup,inside=0。上柱1.5d矩形邊界0.6345–7.7655m亦切入四角支承載荷面。應以實際壓力分佈及合併/截斷自由體求剪力，不容許用完整內柱承載力掩蓋角柱。Edge case只驗局部flush-edge幾何，沒有聲稱它是畫面四角板的完整邊柱模型。

TP08下柱孔洞近面距=2200−400−600=1200mm，小於6d=12462mm。800mm大孔超過忽略小孔條件min(cx/4,d/2)=300mm。放射陰影半角atan(400/1800)，在右側1.5d矩形半寬3715.5mm的失效長度為2×3715.5×400/1800=1651.333333mm。u_eff=28072.666667mm。求解器反而固定`openingWithin6d=false`、扣長0、`openingIgnoredSmall=false`，輸出与無孔TP01相同。孔本身的實際surface load空洞及上柱局部影響另需建立幾何，這裡沒有把未修改面積當完成的整板驗算。

## 上下有效深度及鋼筋来源 / Independent top and bottom depths

X外層與Y內層的方向排序、各層等面積及淨距50mm是本audit明示的配筋設定。層距p=φ+max(φ,50)，每方向多層重心依等面積加權。上下同φ才會同d；不是因同h便同d。SlabInputs只有一個cover，但bottom φX/φY及top φ可不同。現有引擎只由bottom X直徑算d，然後上下共用，並忽略bottom Y直徑差。

TP06 bottom2L-T32：davg=2077mm；top2L-T40：davg=2065mm。下柱負彎矩及向上沖切应採頂筋重心。solver仍用2077mm。未有各方向top獨立φ及錨固詳圖，報告採兩方向T40等量作完整可重算算例，沒有宣稱實際施工已具備該detail。

## 四壓桿平衡與3D模型誠實性 / Four-strut equilibrium and model honesty

先獨立用對稱四桿、上節點中央、四個底節點在水平半徑ah、垂直距z作力學示例。每桿C=N/(4sinθ)，每桿豎向N/4，四桿合計N。單桿水平H=N/(4tanθ)。若四支點位於±X及±Y，穿過兩對相向節點的tie各需H；若四支點在角位，X、Y分量要另乘方向餘弦，不能把H直接全塞兩方向。這只是明示理想桁架的force oracle，不是假設板內已有可用的節點/壓桿寬度。

求解器採z=0.85d及ah=3000mm，給θ約30.48°。畫面四角實際水平半徑√(3600²+3600²)=5091.168825mm；若沿用z=1765.45mm，θ約19.13°，低於規範25°。畫面上/下節點實際垂直距為h−2min(250,0.12h)=1700mm，角度更低。兩者均與計算θ不符，顯示綠/黃壓桿不是分析驗證。[3]

原始引擎`N/(4sinθ)`的豎向平衡是對上柱N，不包括面荷載。它又把下柱承壓用整個N+wA，不是N/4加分配面荷載；不同平衡模型被拼在同一份PASS中。`totalHorizontalTie=N/(2tanθ)`是另一借用解釋，沒有和四角三維tie的方向餘弦、有效band、節點錨固建立一致的節點平衡。

m=1可以是未取confinement增強的保守強度系數，但不是節點尺寸可任意猜的理由。引擎以`wtNode=min(max(2(h−d),200),0.25h)`、upper-cx/2、max(cy,600)猜壓桿斷面，缺少Fig.6.21的節點平衡；CCC/CTT強度數字有輸出，沒有對應節點面積及應力驗收。乾/bedded也沒輸入。獨立oracle故給STM strength `NOT_ASSESSED`，不把相同算式重寫Python便稱獨立code compliance。

## 源碼與未關閉規則 / Open rule and implementation register

`src/engine/transferSlabDesign.ts` lines132–195：所有位置的完整u0/u1；lines229–234及359–383：上下共用bottom d；lines354–383：上柱固定1.15，下柱location只改beta；lines392–471：Mt輸出0、opening無扣減、沒有逐圈已提供links；lines473–512：無支點座標的四桿/猜節點/上下合計0.25%；lines522–544：上述數字進overall verdict。lines106、170、525–529有1e−6padding，嚴格capacity邊界存在微小移位，但本0.0001兩侧反例不靠padding。

`src/engine/slabSolver.ts` lines729–951：transfer branch在一般slab未驗核警告之前return，所以沒有得到lines956–958的「flat-slab punching未完成獨立驗證，不可依賴PASS」保護。lines780–804以0.68ULS估SLS裂縫，並非從同一G/Q組合正式算SLS；lines737–773跨高比/估計撓度不能代替Cl.5.5整棟長期分析。lines890–895將transfer、deflection、cracking合成整體PASS。`SlabViewport3D.tsx` lines866–870畫四角支承、lines910–941畫四根斜桿，沒有算反力；不能聲稱3D模型做過分析。

本次規則清單共12項：荷載算術、受拉層深度、face強度上限、1.5d內柱幾何、edge/corner截斷、上柱周界內面荷載、下柱反力/扣載、moment transfer、opening、links逐圈/錨固、STM節點及角度、每面最少筋。來源及適用條件已盤點12/12；未核定的每面0.25%分母及反力模型保持unverified，其他open discrepancy也不能計為規則合規。10/10案例有實際匯入及solver結果，2/2界限對有預期，其中一對取決於保守配筋假設；1個確定overall false PASS、1個upper local false PASS，另1個條件配筋界限。Browser E2E=0（任務明確禁止）；production mutation=0/4（未執行，不能冒稱4/4）；historical known candidate cases未提供，所以已處置0，總數unknown。

保護性決定：在具名Engineering Lead核定受力模型前，禁用/暫停Transfer Plate路徑的設計依賴及計算書發出。要重新啟用，須分開「修正版release回用簽署」及「舊已發算例/計算書incident closure」。既有已發轉換板計算須逐案列excluded by evidence / affected-no-decision-change / affected-action-required / unresolved，不能因其他元素有PASS或回退舊版而當已安全。此審核沒有歷史項目清單，全部未提供項目保持unresolved，由Release Owner及Engineering Lead接手。

## 數值逐步計算 / Numerical worked checks

以下每例由Python直接用輸入、幾何及所列primary formula凍結，未讀solver輸出產生預期。`As`單位mm²/m；`d,u`為mm；`w`為kN/m²；`N,R,V`為kN；`v,vc,fcu,fy`為N/mm²=MPa。每方向分析帶b=1000mm。β為moment allowance無量綱。數值比較容差1e−6MPa/1e−4kN；acceptance使用原始量，不以容差平移閾值。
'''
for case in M['cases']:
 id=case['id'];o=O[id];p=json.loads((D/case['importFile']).read_text())['inputs'];s=json.loads((D/case['solverFile']).read_text())['result'];tp=s['transferSlab'];lo=o['loads'];bd=o['bottomDepth'];td=o['topDepth'];ms=o['minSteel'];stm=o['fourStrutForceOnly']
 text+=f"\n### {id} / {case['description']}\n\n匯入檔 `{case['importFile']}`；原始結果 `{case['solverFile']}`。\n\n"
 text+=f"**Step 1 — 輸入及受力 / Inputs and actions.** Lx={f(p['lxM'])}m，Ly={f(p['lyM'])}m；h={p['thicknessMm']}mm，cover={p['coverMm']}mm。fcu={p['fcu']}MPa，fy=fyv=500MPa；bottom φX={p['barDiaX']}、φY={p['barDiaY']}mm，spacingX={f(p['barSpacingXmm'])}、spacingY={f(p['barSpacingYmm'])}mm；top φ={p['topBarDia']}mm，spacing={f(p['topBarSpacingMm'])}mm；{p['transferBarLayers']}層。上柱{p['transferUpperColXmm']}×{p['transferUpperColYmm']}mm，下柱{p['colWidthXmm']}×{p['colWidthYmm']}mm，location={p['columnLocation']}。採{case['description']}，不是solver自動證明的邊界條件。\n\n"
 text+=f"**Step 2 — 荷載 / Factored loads.** gsw=24.5×{f(p['thicknessMm']/1000)}={f(lo['selfWeight'])}kPa；w=1.4({f(lo['selfWeight'])}+{f(p['gkFinishesKPa'])})+1.6×{f(p['qkImposedKPa'])}={f(lo['wULS'])}kPa。Nup=1.4×{f(p['transferUpperLoadGkKN'])}+1.6×{f(p['transferUpperLoadQkKN'])}={f(lo['Nupper'])}kN。A=LxLy={f(lo['surfaceArea'])}m²；wA={f(lo['surfaceTotal'])}kN；F=Nup+wA={f(lo['total'])}kN。反力R={f(lo['reactionLower'])}kN，trib area={f(lo['reactionTributaryArea'])}m²；來源為所選平衡/對稱條件及Table2.1，global acceptance=NOT_ASSESSED。[2]\n\n"
 text+=f"**Step 3 — 上下筋重心及深度 / Rebar centroids.** Bottom pitch={p['barDiaX']}+max({p['barDiaX']},50)={f(bd['pitch'])}mm；ybarX=cover+φ/2+(layers−1)pitch/2={f(bd['centroidX'])}mm；dx=h−ybarX={f(bd['dx'])}mm；dy=dx−φ={f(bd['dy'])}mm；dup=(dx+dy)/2={f(bd['d'])}mm。Top同式使用φ={p['topBarDia']}，pitch={f(td['pitch'])}mm，dx={f(td['dx'])}、dy={f(td['dy'])}mm；dlow={f(td['d'])}mm。這是本例等量layer幾何推導；solver上下都用{f(tp['dAvgMm'])}mm。\n\n"
 text+=f"**Step 4 — 鋼筋及每面最低量 / Steel and each-face minimum.** As=L×πφ²/4×1000/s，bottomX={f(ms['bottomX'])}、bottomY={f(ms['bottomY'])}；topX=topY={f(ms['topX'])}mm²/m。Amin,each=0.0025×1000×{p['thicknessMm']}={f(ms['requiredEachFaceEachDirection'])}mm²/m。top/required={f(ms['topRatioOfRequired'])}，獨立最低筋判定={ms['status']}；solver stmMinSteelOk={tp['stmMinSteelOk']}，solver上下合計rho={f(tp['rhoProvidedBothFacesPct'])}%。[3]\n\n"
 for label,key,psi in [('上柱向下 / Upper DOWN','upper',1),('下柱向上 / Lower UP','lower',o['lower']['beta'])]:
  z=o[key];observed=tp['upperPunching' if key=='upper' else 'lowerPunching'];d=z['d'];As=z['As'];rho=100*As/(1000*d);kd=max((400/d)**.25,.67);kf=(min(p['fcu'],80)/25)**(1/3)
  text+=f"**Step {5 if key=='upper' else 6} — {label}.** u0={f(z['u0'])}mm；a=1.5d={f(1.5*d)}mm；u1={f(z['u1'])}mm；Ainside={f(z['A1'])}m²。"
  if key=='upper': text+=f"自由體V1=Nup+wAinside={f(lo['Nupper'])}+{f(lo['wULS'])}×{f(z['A1'])}={f(z['Vcut'])}kN，β={psi}。"
  else:text+=f"自由體條件V1=R−wAinside={f(lo['reactionLower'])}−{f(lo['wULS'])}×{f(z['A1'])}={f(z['Vcut'])}kN，β={psi}；若有上柱/反力被截入，須另外扣入，不能用本條件數字驗收。"
  text+=f" v0=βVface×1000/(u0d)={f(z['beta'])}×{f(z['Vface'])}×1000/({f(z['u0'])}×{f(d)})={f(z['v0'])}MPa。face上限=min(0.8√{p['fcu']},7)={f(z['faceLimit'])}MPa。v1=βV1×1000/(u1d)={f(z['beta'])}×{f(z['Vcut'])}×1000/({f(z['u1'])}×{f(d)})={f(z['v1'])}MPa。\n\n"
  text+=f"Table6.3：ρ=100As/(bd)={f(rho)}%；kd=max((400/{f(d)})^0.25,0.67)={f(kd)}；kf=(min({p['fcu']},80)/25)^(1/3)={f(kf)}。vc=(0.79/1.25)×{f(rho)}^(1/3)×{f(kd)}×{f(kf)}={f(z['vc'])}MPa。v1/vc={f(z['ratio'])}；no-links conditional acceptance={z['localNoLinks']}。有合資格min-links的假想vc={f(z['vcQualifyingLinks'])}MPa，未作已提供capacity credit。solver u0={f(observed['u0Mm'])}、u1={f(observed['u1Mm'])}mm，Veff={f(observed['Veff_kN'])}kN；v0={f(observed['v0FaceMPa'])}、v1={f(observed['v1MPa'])}MPa，vc={f(observed['vcMPa'])}MPa，local={observed['status']}。[2]\n\n"
 text+=f"**Step 7 — 四桿純力平衡 / Force-only STM.** z假設=0.85×{f(bd['d'])}={f(stm['zAssumed'])}mm；ah輸入={f(stm['aAssumed'])}mm；θ=atan(z/ah)={f(stm['thetaDeg'])}°。C=N/(4sinθ)={f(lo['Nupper'])}/(4sin{f(stm['thetaDeg'])}°)={f(stm['CperLeg'])}kN；每桿豎向Csinθ={f(stm['verticalPerLeg'])}kN；4Csinθ={f(stm['sumVertical'])}kN，residual={f(stm['equilibriumResidual'])}kN。每桿水平H=Ccosθ={f(stm['horizontalPerLeg'])}kN。θ範圍驗收={stm['angleAdmissible']}，但指定支點坐標/節點/錨固不足，strength=NOT_ASSESSED。solver CperLeg={f(tp['strutForcePerLegKN'])}kN，σstrut={f(tp['sigmaStrutMPa'])}MPa，limit={f(tp['fceStrutMPa'])}MPa，tie force/m={f(tp['tieForcePerM_kN'])}kN/m，As tie={f(tp['AsTieReqMm2PerM'])}mm²/m；這些solver強度數字不是本oracle接受的model。[3]\n\n"
 if o['exactMoment']:
  e=o['exactMoment']; text+=f"**Step 8 — 指定彎矩 / Exact moment.** Mt={f(e['M'])}kNm，xface={f(e['xFaceM'])}m，x1={f(e['xRingM'])}m。Veff,face=R+1.5Mt/xface={f(lo['reactionLower'])}+1.5×{f(e['M'])}/{f(e['xFaceM'])}={f(e['VeffFace'])}kN。vface={f(e['vFace'])}MPa，face acceptance={e['faceVerdict']}。Veff,1=Vcut+1.5Mt/x1={f(e['VeffRing'])}kN，v1={f(e['vRing'])}MPa。face比1.5d控制；不能因遠周界安全而忽略face FAIL。[2]\n\n"
 else:text+="**Step 8 — 適用性及驗收 / Applicability.** 平衡模型、受拉筋延續及實配links須逐項有證據；本例沒有作整體code-compliance PASS。孔洞/角柱/edge的附加限制見上文，原始算术不得覆蓋NOT_ASSESSED。\n\n"
 text+=f"**Step 9 — 實際局部及整體判定 / Actual local and overall verdicts.** solver upper={tp['upperPunching']['status']}、lower={tp['lowerPunching']['status']}、punching={s['punching']['status']}、transfer={tp['status']}、deflection={s['deflection']['status']}、cracking={s['cracking']['status']}、overall={s['overallStatus']}。Independent min-face={ms['status']}；工程overall={o['engineeringOverall']}。原始solver全部steps、warning、strips、curves在JSON中保存。\n\n"
 text+='**Step 10 — 借用抗彎結果的可追算性 / Observed flexure, not an independent model endorsement.** 下列M由solver固定分配模型輸出；只用section原式核對其後計算鏈，不接受該M為已核定的板分析。K=M×10⁶/(fcubd²)，z=d[0.5+√(0.25−K/0.9)]≤0.95d，As=M×10⁶/(0.87fyz)。若K>K′則單筋式不適用，solver的假定compression深度不被本checker接受。Cl.6.1.2.4：印刷pp.46–47 / PDFpp.60–61。[2]\n\n'
 for strip in s['strips']:
  text+=f"`{strip['id']}`：M={f(strip['momentKNmPerM'])}kNm/m，d={f(strip['dEffMm'])}mm，b=1000mm，K={f(strip['K'])}、K′={f(strip['Kprime'])}，z={f(strip['zMm'])}mm，As_req={f(strip['AsReqMm2PerM'])}、As_prov={f(strip['AsProvMm2PerM'])}mm²/m，solver={strip['status']}。\n\n"
text+='''## References

[1]: https://www.bd.gov.hk/en/resources/codes-and-references/codes-and-design-manuals/index.html "BD official codes index checked 9 December 2026"
[2]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf "BD Code of Practice for Structural Use of Concrete 2013 2020 Edition"
[3]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e_amendment202404.pdf "BD April 2024 amendments including strut-and-tie system"
[4]: https://www.housingauthority.gov.hk/common/pdf/business-partnerships/resources/concrete.pdf "September 2013 Manual for Design and Detailing of Reinforced Concrete secondary explanation"
'''
(D/'plate.md').write_text(text)
print('Wrote plate.md',len(text),'characters')
