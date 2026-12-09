HKStructViz v0.15.1 的 Transfer Beam 路徑存在確切 false PASS。原始拉桿 DCR = 1.0000005 時，整體與轉換梁均為 `PASS`，同一拉桿步驟卻為 `FAIL`。主案例亦發現荷載不共存及偏心壓桿控制側選錯。這條計算路徑應暫停工程依賴；本報告沒有修改產品，也沒有作發布或簽核。

# 轉換梁獨立手算 / Transfer beam independent check

作者：Manus AI，獨立 checker。凍結版本 `v0.15.1`，SHA `7377333ac3e3ece53b9acd77e1cb4e498b469531`。核對開始及完成時 repo SHA 相同，`git diff --name-only` 均為空。只在 `/home/ubuntu/transfer-audit151/beam/` 產生文件。Developer、Engineering Lead、QA Lead 及 Release Owner 未由本次指派；本 checker 不代其作工程簽核。本章列出匯入函式及原版求解器結果。正式站畫面與 A4 另見[逐例核對](../qa/parity.md)。

規範主來源是 BD《Code of Practice for Structural Use of Concrete 2013》2020 Edition，配合 April 2024 amendment 的 Cl.6.9。基礎版本、2024 PDF 和官方網址已核對；頁碼以第一頁起計、one-based。2024 PDF 的印刷頁碼與 PDF 頁碼相同，例如印刷 `-6-` 即 PDF p.6。[1] [2]

本報告按 September 2013《Manual for Design and Detailing of Reinforced Concrete to the Code of Practice for Structural Use of Concrete 2013》的「輸入 → 公式 → 代入 → 結果 → 選筋／原因」方式寫。手冊是 HA 網站提供的次級說明，不是 BD CoP。其 §1.3 印刷 p.2／PDF p.6 區分 `Ceqn` 與手冊自推 `Eqn`；Worked Example 3.4 位於印刷 pp.21–22／PDF pp.25–26。本次核實的官方 340-page PDF SHA256 為 `52863c89a775a1bd41b34f16255770e488a6f32a1638b0e65d0ba234f316b249`。這些是實際 PDF 頁序，不沿用未核實的頁碼偏移。2013 手冊沒有 2024 新增的 Cl.6.9；以下 STM 方程直接核对 2024 官方文本，不聲稱是手冊原題。[3]

## Step 1 — 固定單一荷載 / Freeze one load and its units

四個主檔是 `BEAM-centre.hkstruct.json`、`BEAM-offset.hkstruct.json`、`BEAM-below.hkstruct.json` 和 `BEAM-above.hkstruct.json`。每個檔均是完整 `app: HKStructViz`、`schemaVersion: 2.0.0`、`element: beam` envelope，包含完整梁輸入及唯一啟用的 `ORACLE` load case。使用真實 `importElementJsonPayload` 匯入 `useBeamStore`，4/4 均 accepted，active element 是 beam，Store 輸入與檔案深層值完全相同。證據：`import-proof.json`。

支承是左 pin、右 roller；跨度中心至中心 `L = 6.000 m`。矩形梁 `b = 1000 mm`、`h = 2600 mm`，C50，主筋 Grade 500B。底筋手配 `8T40`，頂部／架立筋 `4T32`。保護層量至箍筋外緣 `c = 50 mm`，箍筋直徑 `16 mm`。上柱沿梁方向 `c_x = 900 mm`，跨梁方向 `c_y = 900 mm`；兩支座承壓長度 `w_s = 1000 mm`。腹板宣告兩面兩方向 T20@200。下層高度 `H_s = 5.5 m`。

主中心與偏心 oracle 只有一個向下柱荷載 `P = 1000.000 kN`。指定 `pointLoadGk = 1000`、`γG = 1.0`、`γQ = 0`，因此本 oracle 的設計荷載是 `P_d = 1.0 × 1000 + 0 × 0 = 1000.000 kN`。這是靜力驗證工況，不是聲稱建築物 ULS 已採納所有 Table 2.1 組合。所有 UDL、TDL、額外点荷載及軸力均為零，自重 OFF。沒有風載、柱端彎矩或其他作用混入 oracle。正式工程組合須另依 Cl.2.3.2.1、Table 2.1，印刷 p.11／PDF p.25。[1]

符號：向上反力為正，向下外荷載以 `−P` 表示；壓桿 `C` 記正壓力，拉桿 `T` 記正拉力。左水平外反力為零。

## Step 2 — 獨立幾何與適用範圍 / Independent geometry and regime

由指定單層底筋位置推導：

\[
a_t=c+\phi_{link}+\phi_t/2=50+16+40/2=86.000\text{ mm}
\]
\[
d=h-a_t=2600-86=2514.000\text{ mm}
\]

`d` 的定義見 CoP Cl.1.5，印刷 p.4／PDF p.18；名義保護層包括箍筋見 Cl.4.2.4.1(a)，印刷 p.28／PDF p.42。這個減法是指定排筋的幾何推導，不是 CoP 編號方程。[1]

獨立 STM 明確指定上部節點軸線距梁頂 `y_u = 200 mm`，底部拉桿軸線距梁底 `86 mm`：

\[
z=h-y_u-a_t=2600-200-86=2314.000\text{ mm}
\]

`200 mm` 是本 oracle 的節點軸線試定值，不是法定係數，也不是從求解器的 `0.85d` 反抄。其完整節點面幾何尚未由 Fig.6.21 塑性節點條件設計，所以後面的獨立 `PASS` 只限明確列出的局部條件，完整 STM 是 `NOT_ASSESSED`。CoP Cl.6.9.2 要求節點尺寸按靜力平衡和塑性應力狀態決定，印刷／PDF p.6；没有規定 `z = 0.85d`。[2]

正常比例分類應讀 Cl.5.2.1.1(a)，印刷 p.36／PDF p.50：「span 不少於 2h」是 simply supported beam，否則才是 deep beam。因此：

\[
L/h=6000/2600=2.307692>2.0\quad\Rightarrow\text{正常比例梁，局部集中荷載和支座 D 區可用 STM}
\]

本例有效跨距按 Cl.5.2.1.2(b) 及 Fig.5.3 可取中心至中心 6000 mm；`clear+d = 5000+2514 = 7514 mm` 並不控制。app 用 `clear/h = (6000−1000)/2600 = 1.923077`，再加 `av/d ≤ 2` 的另一條件，標記 `DEEP_BEAM_STM`。局部 D 區用 STM 有依據；把 `av/d ≤ 2` 或淨跨的非嚴格 `≤` 稱為 Cl.5.2.1.1 的全球 deep-beam 定義則不吻合原文。Cl.6.1.2.1(a) 排除深梁的普通梁設計範圍，2024 修訂允許參考 specialist literature 或 Cl.6.9，不是所有轉換梁都自动變成全球深梁。[1] [2]

## Step 3 — 中心柱的帶符號反力 / Signed reactions for the centre column

中心柱 `a = 3000 mm`。由整體靜力：

\[
\sum M_L=0:\quad R_R L-Pa=0
\]
\[
R_R=1000\times3000/6000=+500.000\text{ kN}
\]
\[
R_L=P-R_R=1000-500=+500.000\text{ kN}
\]
\[
\sum V=+500+500-1000=0.000\text{ kN}
\]
\[
\sum M_L=+500\times6000-1000\times3000=0.000\text{ kN mm}
\]

正彎矩及剪力：柱左 `V = +500 kN`，柱右 `V = −500 kN`。`M(x)=500x` kNm，`0≤x≤3 m`；`M(x)=500(6−x)` kNm，`3≤x≤6 m`。所以 `M_max = 500×3 = +1500.000 kNm`。以上是第一原理，不套用連續梁係數表。Cl.6.9.2 印刷／PDF p.6 要求邊界力和內力以靜力／桁架平衡求得。[2]

## Step 4 — 中心柱兩條壓桿及拉桿 / Both centre struts and tie

兩側水平 run 均為 3000 mm：

\[
\theta_L=\theta_R=\tan^{-1}(2314/3000)=37.644200^\circ
\]

`25°≤θ≤60°` 成立，局部角度 `PASS`，來源 Cl.6.9.2，印刷／PDF p.6。[2]

\[
C_L=C_R=R/\sin\theta=500/\sin37.644200^\circ=818.657296\text{ kN，壓力}
\]
\[
T=R_La/z=500\times3000/2314=648.228176\text{ kN，拉力}
\]

每個支座節點的水平平衡是 `C_i cosθ_i−T = 0`，垂直平衡是 `R_i−C_i sinθ_i = 0`。上節點的垂直平衡為 `C_L sinθ_L+C_R sinθ_R−P=500+500−1000=0`。上節點的兩個水平分量互相抵銷。不能先取反力絕對值再假裝任何負反力均為有效壓桿；本例兩個帶符號反力本身均正。

由 Cl.6.9.3.4(a)，Eq.6.81，印刷／PDF p.9：[2]

\[
A_{s,req}=T10^3/(0.87f_y)=648.228176\times1000/(0.87\times500)=1490.179716\text{ mm}^2
\]
\[
A_{s,prov}=8\times\pi40^2/4=10053.096491\text{ mm}^2
\]
\[
DCR_{tie}=1490.179716/10053.096491=0.148230917<1\quad\Rightarrow\text{局部面積 PASS}
\]

這個面積 PASS 沒有核實節點內均勻排筋或有效錨固。Cl.6.9.3.4(b) 要求拉桿筋重心與模型軸線一致，且均勻分佈於節點深度；單一排筋 count 不是該條的完整證明。

## Step 5 — 中心柱壓桿、節點和承壓限值 / Strut, node and bearing limits

為局部壓桿投影試算，取支座拉桿節點厚度 `w_t = 2a_t = 172 mm`。它是試定幾何，完整節點形狀仍須按 Fig.6.21 檢查：

\[
w_i=w_s\sin\theta_i+w_t\cos\theta_i
=1000\sin37.644200^\circ+172\cos37.644200^\circ=746.948997\text{ mm}
\]
\[
\sigma_{s,L}=\sigma_{s,R}=818.657296\times1000/(1000\times746.948997)=1.096001600\text{ MPa}
\]

不給予額外約束增益，取 `m=1.0`。CoP Cl.6.9.3.1、Eq.6.74 的壓桿限值：

\[
f_{ce,s}=0.32mf_{cu}=0.32\times1\times50=16.000\text{ MPa}
\]
\[
DCR_s=1.096001600/16=0.068500100<1\quad\Rightarrow\text{試定支座端壓桿面局部 PASS}
\]

Eq.6.74 在印刷／PDF p.7；`m = √(A₂/A₁) ≤ 2` 的分佈面積及載入面積幾何在 Fig.6.23，p.8。本例不臆造 A₂ 來增加容量。[2]

節點強度依 Cl.6.9.3.2，p.8：CCC `0.45mfcu = 22.500 MPa`；CCT `0.40mfcu = 20.000 MPa`；CTT `0.32mfcu = 16.000 MPa`。本三桿模型上節點是兩壓桿加垂直壓力，分類 CCC；兩支座是壓桿、反力和一條拉桿，分類 CCT。[2]

\[
\sigma_{top}=1000\times1000/(900\times900)=1.234567901\text{ MPa}
\]
\[
DCR_{CCC,vertical}=1.234567901/22.5=0.054869684
\]
\[
\sigma_{sup,L}=\sigma_{sup,R}=500\times1000/(1000\times1000)=0.500000\text{ MPa}
\]
\[
DCR_{CCT,vertical}=0.5/20=0.025000
\]

垂直承壓面的局部應力低於節點限值。上節點的兩個斜面、節點內塑性應力及壓桿上端有效寬度尚未給定，不能由這三個面平均值宣告所有節點面均 PASS。

承壓條件須另選 Cl.6.9.3.3，印刷／PDF p.9：dry concrete `0.27mfcu = 13.500 MPa`；bedded concrete `0.40mfcu = 20.000 MPa`；符合尺寸限制的 cast-in steel bearing plate `0.80mfcu = 40.000 MPa`。須按兩個接觸面較弱混凝土取 fcu。若另指定 bedded bearing 且兩面同為 C50，top bearing DCR `1.234567901/20 = 0.061728395`。檔案沒有 bearing type 或另一接觸面的混凝土級別；正式 bearing verdict 是 `NOT_ASSESSED`，不默認整澆接口等同 bedded interface。[2]

## Step 6 — 錨固、配筋和未評估項 / Anchorage, provision and not-assessed checks

由 Eq.6.81，full-yield 拉桿鋼筋應力是 `f_s = 0.87×500 = 435 MPa`。若 ribbed bars 且具有 Table 6.2 最低箍筋，Cl.8.4.4、Eq.8.3、Table 8.3 採 `β=0.50`，混凝土強度在 bond 計算 capped at C60：

\[
f_{bu}=0.50\sqrt{\min(50,60)}=3.535533906\text{ MPa}
\]
\[
l_b\ge f_s\phi/(4f_{bu})=435\times40/(4\times3.535533906)=1230.365799\text{ mm}
\]

來源：Cl.8.4.1–8.4.3、Eq.8.2，印刷 p.117／PDF p.131；Cl.8.4.4–8.4.5、Eq.8.3–8.4、Table 8.3，印刷 p.118／PDF p.132。Cl.6.9.3.4(c)，印刷／PDF p.10，規定由 strut edge 與 bearing surface 交點起算，直筋應伸出節點；Fig.6.25 位於 p.11。[1] [2]

app 未輸入或核對該起算點、實際鋼筋伸長、端部 overhang、彎鉤／機械錨固及節點排筋。`w_s = 1000 mm` 也不能當作可用錨固長度；它短於上述 full-yield 長度，且起算點不是支座一端。沒有詳圖時錨固為 `NOT_ASSESSED`。若未提供最低箍筋，Table 8.3 規定梁的 bond 應用 plain-bar 值，不可直接拿 `β=0.50`。

對本 oracle 的有效箍筋聲明，app 自動選 `T16-150 (2L)`。手算其剪筋面積比 `2(π16²/4)/150 = 2.680826 mm²/mm`；C50 最低 link demand `v_r b/(0.87fyv)`，其中 `v_r = 0.4(50/40)^(2/3)`。此數值比遠低於已配比，但箍筋實際包圍／錨固及本例的完整 shear provision 仍非現場詳圖驗證。Cl.6.1.2.5、Tables 6.2–6.3，印刷 pp.48–49／PDF pp.62–63。[1]

腹板兩面每方向同樣 T20@200 的宣告：

\[
\rho=2(\pi20^2/4)/(1000\times200)\times100=0.314159265\%\ge0.25\%
\]

Cl.6.9.3.5，印刷／PDF p.11，要求每面均勻正交網筋及最低 0.25%。本試算的總截面比 `PASS` 有「兩面、兩方向同樣配置」這個前提；app 只有單一 scalar，未獨立核實各方向連續性或節點內配置。[2]

底筋在指定單層水平可放下：箍筋內淨寬 `1000−2(50+16)=868 mm`。以 40 mm 淨間距試排，所需寬 `8×40+7×40=600 mm`，小於 868 mm。這是幾何試排，不代替 cover/fire、aggregate、Cl.8.2 或 Cl.6.9.3.4(b) 節點內均勻分佈驗證。

`H_s/700 = 5500/700 = 7.857143 mm` 是 Cl.5.5(g) 的側向相對位移限值，印刷 p.44／PDF p.58；檔案沒有 actual drift，不可顯示已通過。Cl.5.5 的施工序列、支承軸向縮短、上下層剛度、轉換層變形及側向作用也未計算。短剪跨增強 Cl.6.1.2.5(g)–(h)，印刷 p.51／PDF p.65，需相應底筋延伸／錨固；文字提示不是可採用增強容量的 proof。[1]

## Step 7 — 只移動上柱位置 / Move only the column position

`BEAM-offset` 相對 `BEAM-centre` 唯一差異是 `pointLoadPosM: 3.0 → 2.0`。其他輸入，包括 `P=1000 kN`、所有零載重及底筋，逐項相同，manifest 有 diff 證據。

\[
R_R=P a/L=1000\times2000/6000=+333.333333\text{ kN}
\]
\[
R_L=P(L-a)/L=1000\times4000/6000=+666.666667\text{ kN}
\]
\[
\sum V=666.666667+333.333333-1000=0.000\text{ kN}
\]
\[
\sum M_L=333.333333\times6000-1000\times2000=0.000\text{ kN mm}
\]
\[
M_{max}=R_La=666.666667\times2=+1333.333333\text{ kNm}
\]

同一獨立 `z = 2314 mm`：

\[
\theta_L=\tan^{-1}(2314/2000)=49.163005^\circ;\quad
\theta_R=\tan^{-1}(2314/4000)=30.049381^\circ
\]
\[
C_L=666.666667/\sin49.163005^\circ=881.166351\text{ kN}
\]
\[
C_R=333.333333/\sin30.049381^\circ=665.673197\text{ kN}
\]
\[
T=C_L\cos49.163005^\circ=C_R\cos30.049381^\circ
=666.666667\times2000/2314=576.202823\text{ kN}
\]

上節點水平分量互相抵銷，兩個垂直分量合為 1000 kN，並非把左反力套入兩條壓桿。兩角度均在 Cl.6.9.2 範圍內，局部角度 `PASS`。[2]

\[
w_L=1000\sin49.163005^\circ+172\cos49.163005^\circ=869.045387\text{ mm}
\]
\[
w_R=1000\sin30.049381^\circ+172\cos30.049381^\circ=649.628408\text{ mm}
\]
\[
\sigma_{s,L}=881.166351\times1000/(1000\times869.045387)=1.013947447\text{ MPa}
\]
\[
\sigma_{s,R}=665.673197\times1000/(1000\times649.628408)=1.024698410\text{ MPa}
\]

右壓桿力較小，但應力較大；應以 `max(C_L/A_L,C_R/A_R)` 控制。右側局部 DCR 是 `1.024698410/16 = 0.064043651`。拉桿 `As_req=576.202823×1000/435=1324.604192 mm²`，DCR `0.131760815`。上柱垂直面應力保持 `1.234567901 MPa`。支座左面 `0.666666667 MPa`，右面 `0.333333333 MPa`。條文限值仍是 Step 5 的 Eq.6.74–6.79，不能只因左側反力最大而省略右側面。[2]

## Step 8 — 獨立界限的兩側 / Independently derived two-sided limit

本組只變柱荷載，保留中心柱。局部拉桿容量從獨立幾何和 Eq.6.81 推導，不從 app PASS/FAIL 反推：

\[
T_R=0.87f_yA_s/1000=435\times10053.096491/1000=4373.096973\text{ kN}
\]
\[
T=P L/(4z)\quad\Rightarrow\quad
P_{crit}=4zT_R/L=4\times2314\times4373.096973/6000=6746.230932\text{ kN}
\]

`BEAM-below`：

\[
P_-=0.9999P_{crit}=6745.556308\text{ kN};\quad
R_L=R_R=P_-/2=+3372.778154\text{ kN}
\]
\[
T_-=6745.556308\times6000/(4\times2314)=4372.659664\text{ kN}
\]
\[
A_{s,req,-}=4372.659664\times1000/435=10052.091182\text{ mm}^2
\]
\[
DCR_-=10052.091182/10053.096491=0.999900000\quad\Rightarrow\text{局部 tie PASS}
\]

`BEAM-above`：

\[
P_+=1.0001P_{crit}=6746.905555\text{ kN};\quad
R_L=R_R=P_+/2=+3373.452777\text{ kN}
\]
\[
T_+=6746.905555\times6000/(4\times2314)=4373.534283\text{ kN}
\]
\[
A_{s,req,+}=4373.534283\times1000/435=10054.101801\text{ mm}^2
\]
\[
DCR_+=10054.101801/10053.096491=1.000100000\quad\Rightarrow\text{局部 tie FAIL}
\]

兩個 `DCR` 不可因顯示為 `1.00` 而變成相同 verdict。兩側角度保持 `37.644200°`。below 的兩壓桿均 `5522.298889 kN`，above 均 `5523.403459 kN`；相應試定端面應力 `7.393140509／7.394619285 MPa`，DCR `0.462071282／0.462163705`。below／above 上柱垂直面應力為 `8.327847294／8.329513030 MPa`。每個支座垂直面為 `3.372778154／3.373452777 MPa`。兩例的 `ΣV` 及 `ΣM_L` 均為零。局部 tie 一側通過、一側不通過，完整 STM 仍因節點和錨固未 assessed 而不能作整體 PASS。[2]

## Step 9 — 同一輸入的原版實際值 / Exact app solver outputs

原版 `analyzeBeam` 及所有完整 trace/stations 已保存 `actual-solver-output.json`；匯入後輸入未經人為調整。下列是原始數值，不是以獨立結果代寫 app 輸出。

中心：`overallStatus=PASS`，`transferBeam.status=PASS`，`regime=DEEP_BEAM_STM`。反力 `+500.000／+500.000 kN`，`Mmax=+1500.000 kNm`，`d=2514 mm`。app `z=2136.9 mm`，角度 `35.462271°／35.462271°`，壓桿 `861.821213／861.821213 kN`，拉桿 `982.731995 kN`。拉桿 As `2259.154011 mm²`，DCR `0.224722205`；app 壓桿 DCR `0.074783828`。上柱應力 `1.728395062 MPa`，top bearing DCR `0.086419753`；支座 DCR `0.025000`。

偏心：`overallStatus=PASS`，`transferBeam.status=PASS`，同樣 `DEEP_BEAM_STM`。反力 `+666.666667／+333.333333 kN`，`Mmax=+1333.333333 kNm`。app 角度 `46.895364°／28.112247°`；壓桿 `913.108187／707.413053 kN`，拉桿 `873.539551 kN`。拉桿 As `2008.136899 mm²`，DCR `0.199753071`。app 只報左壓桿應力 `1.077235537 MPa`，DCR `0.067327221`；支座控制 DCR `0.033333333`。

below：`overallStatus=FAIL`，`transferBeam.status=FAIL`。反力 `+3372.778154／+3372.778154 kN`；壓桿約 `5813.463519 kN`，拉桿 `6629.074008 kN`，As `15239.250593 mm²`，DCR `1.515876288`。above 同樣雙 FAIL，反力 `+3373.452777／+3373.452777 kN`；壓桿 `5814.626328 kN`，拉桿 `6630.399955 kN`，As `15242.298748 mm²`，DCR `1.516179494`。所以四個主檔的 app 整體狀態不是獨立 tie 兩側的 oracle verdict；兩者必須分開記錄。

四個主檔的實際配筋標籤都是 `8T40`、`4T32`、`T16-150 (2L)`。各 `beam.transfer.*` 的 exact `value/unit/status` 已列於 `case-manifest.json`，parent 可逐項對 screen/print。兩個接近獨立界限的主檔即使 app 都 FAIL，也保留其用途：驗證 first-principles 的局部 `0.9999／1.0001` 交界，而不是調整 reference 去迎合 app。

## Step 10 — 荷載不共存及偏心漏側 / Non-coexistent loads and missed offset side

**TB-01，High，確定差異：同一 ORACLE 的反力與 STM 柱力不是同一個荷載。** 原版 `beamSolver.ts` L1455–1457 固定計算 `Pd = 1.4G+1.6Q`；L1091–1094 的 load-case 反力計算卻使用指定 γG、γQ 和 extra point，然後 L2253–2265 把固定 Pd 與 `primaryCase.reactions_kN` 一起傳入 STM。[4]

中心例 ULS trace 的 `point_kN = 1000`；STM 的 `Pd_col_kN = 1400`。app 壓桿垂直分量合為 1000，但上節點載荷宣告為 1400：

\[
\Sigma V_{top,app}=500+500-1400=-400.000\text{ kN}
\]

即使完全保留 app 自己的 `z=2136.9 mm`，其反力支配的拉桿應是：

\[
T_{eq,app}=500\times3000/2136.9=701.951425\text{ kN}
\]

app 報 `982.731995 kN`，多 `280.780570 kN`，即 **40.000%**。因此每個支座節點水平殘差不是零。app 的 `max(M/z, directColTie)` 沒有修補平衡，只是用不共存柱荷載放大 tie。與本獨立 `z=2314 mm` 比較，總差 `+51.602789%`；當中 `+8.287706%` 是不同節點軸線模型的效應，另 `×1.4` 是確定荷載錯置。兩種原因分開，不把幾何試定差異冒充 code error。

偏心亦有 `ΣV_top = −400 kN`，app tie 相對其 own-geometry equilibrium 多 `249.582729 kN`。上柱平均承壓 `1.728395062` 對正確單載 `1.234567901 MPa` 同樣多 40%。本四例的這個 bug 高估 tie/bearing，但其他使用不同 γ、額外 point、case order 或多工況的結果可能低估；未測工程檔不能一律判「保守而安全」。

**TB-02，High，確定差異：控制側應按應力，app 按最大壓力挑側。** 原版 `transferBeamDesign.ts` L155–163 先比較 `Cs_left ≥ Cs_right`，只用該側角度求 w 和 stress。[5]

不用本獨立節點模型，直接保留 app 的 z，再以每一側自身幾何重算：

\[
\sigma_{L,appgeom}=1.077235537\text{ MPa};\quad
\sigma_{R,appgeom}=1.135660480\text{ MPa}
\]
\[
DCR_{correct}=1.135660480/16=0.070978780
\]
\[
\text{understatement}=1-0.067327221/0.070978780=5.144578\%
\]

應力少報 `0.058424942 MPa`。這個差異不依賴 checker 的 200 mm 上節點軸線選擇。此低載例沒有 crossing unity，但給出可重現的控制側錯誤；不能靠對稱例左右相同來驗證偏心模型。

## Step 11 — 確切 false PASS 的隔離探針 / Isolated definite false PASS

另外保存 `threshold-probe.cjs` 及 `threshold-probe.json`，以及可匯入的 `BEAM-threshold-below.hkstruct.json`、`BEAM-threshold-above.hkstruct.json`。這是獨立於四個主檔的決策診斷。取同一梁的 app-declared 幾何 `z=0.85d=2136.9 mm` 作指定診斷幾何，以 γG=1.4 令 frame 和 STM 荷載共存。這個診斷不是把 `0.85d` 說成 CoP 要求，而是把其他因素固定，獨立用直接桁架平衡及 Eq.6.81 隔離 verdict 閾值。

\[
P_{k,crit}=0.87f_yA_sz/(1.4\times1500\times1000)=435\times10053.096491\times2136.9/(1.4\times1500\times1000)=4449.938535\text{ kN}
\]

分別指定 `Pk = Pk,crit × 0.9999995` 和 `Pk = Pk,crit × 1.0000005`。Python/Node 的 raw float 比對結果，不以 display rounding 判斷：below 實際 tie DCR `0.9999994999999999`，overall、transfer 和 tie trace 全 PASS；above tie DCR `1.0000005000000003`，overall、transfer **仍 PASS**，`beam.transfer.stm_tie_web.status` 卻是 **FAIL**。

**TB-03，High，確定 false PASS：** `transferBeamDesign.ts` L199–206 在 failFlags 用 `>1.0+1e−6`，但 trace L398 用 `>1`。Eq.6.81 resistance 已超出，status 不能借數值容差移動 unity threshold。source 同時對 strut、top bearing、support bearing 及 vmax 加類似 padding；本次 runtime 只證明 tie 路徑，其他未逐一 crossing 測試。[5]

**TB-04，High，缺少必要查核卻整體 PASS：** 中心／偏心例沒有錨固長度和 actual drift，也没有完整塑性節點及每一端面模型；結果介面仍把 `transferBeam.status` 放入整體 PASS。Cl.6.9.2、6.9.3.4(b)–(c) 與 Cl.5.5 的必要項只有文字 note／limit，不是 assessed 值。建議完整判定為 `NOT_ASSESSED` 或 blocked，並分開保留已驗算局部面積／角度。

**TB-05，Medium，regime 的定義不吻合：** Step 2 已量化 `L/h=2.307692` 對 `clear/h=1.923077`；app 另把 short shear span 當作全球 deep-beam trigger。這不是本例 local STM 不適用，而是 provenance 和全域設計分支所宣告的理由不正確。

**TB-06，Medium，承壓條件未輸入：** app 把上柱整澆界面自動採 Eq.6.79 bedded `0.4fcu`，未輸入 dry/bedded/cast-in steel 或較弱接觸面級別。可能需要較小的 dry limit，或僅以 monolithic nodal model 處理，應有明確界面模型才選條文，不以「較 CCC 保守」代替適用性。

**TB-07，Medium，條文頁碼溯源錯置：** `beam.transfer.regime.copSource.pdfPage=5`，Cl.6.9.2 實際在 p.6；strut/nodes 的 `pdfPage=7` 只到 Eq.6.74，nodes Eq.6.75–6.77 在 p.8，bearing 在 p.9；tie/web `pdfPage=9` 只覆蓋 Eq.6.81，arrangement/anchorage 在 p.10，web 在 p.11。`makeTransferCopRef` 對 base paper 的 short-shear 使用 `pdfPage=51`，實際印刷 p.51 是 PDF p.65，且 Fig.9.7 印刷 p.148 是 PDF p.162。不可用單一錯頁括起多個 clause，也不可把印刷頁直接填 pdfPage。[1] [2] [5]

## 重現命令與查核分母 / Reproduction and audit counts

```bash
cd /home/ubuntu/transfer-audit151/beam
python3 reference.py > reference-stdout.json
/home/ubuntu/hk-struct-viz/node_modules/.bin/tsc \
  /home/ubuntu/hk-struct-viz/src/engine/beamSolver.ts \
  --outDir ./compiled --target ES2022 --module commonjs \
  --moduleResolution node --skipLibCheck
node run-actual.cjs
python3 build-evidence.py
/home/ubuntu/hk-struct-viz/node_modules/.bin/esbuild import-proof.ts \
  --bundle --platform=node --format=esm \
  --define:import.meta.hot=undefined --outfile=import-proof.mjs
node import-proof.mjs
node threshold-probe.cjs
```

建議直接執行 `bash reproduce.sh`；此流程已由乾淨的 compiled 目錄成功重跑，完整 terminal 證據在 `reproduction.log`。`compiled/utils/elementTransfer.js` 由 esbuild 直接 bundle 原版匯入程式，供 `run-actual.cjs` 的純 migration validator 用。真實 complete-import 證明同樣直接 bundle 原版 import/store，僅將 development HMR hook 關掉，沒有換算或 monkey-patch solver。`analyzeBeam` 則由原版 TypeScript 無改動編譯。

本子任務的關鍵 rule inventory 12 項：signed frame equilibrium、兩側 truss equilibrium、angle、tie resistance、兩侧 stress governing、regime、nodal plastic geometry、bearing type/weak side、anchorage、web each face/direction、Cl.5.5、provenance pages。完全可核證且與適用物理／條文一致的項目 2/12：signed frame equilibrium 及已指定模型的角度限值；其餘 9/12 有確定差異或缺少必要查核。實際腹板兩方向及每面詳圖是 1/12 unverified。缺少必要節點、bearing、anchorage 或 Cl.5.5 查核都列 discrepancy open，不當成自動豁免。局部數值正確不把整個 rule 較大的 scope 偽裝已 verified。

主案例 import 4/4，independent local tie boundary 2/2；app local/overall threshold outcomes 試 2/2，below 正確、above false PASS，所以正確 1/2。Browser screen/print parity 0/4，本子任務未執行，交 parent；全系統 Pilot A/B/C 及 canonical mutation suite 0/4 本次未執行，沒有宣稱整個產品通過。歷史候選工程檔數未提供，disposition 0/unknown；舊版同一 assumptions 是否受影響為 unresolved，不能用過去 release 綠燈排除。本報告發現的新 transfer 問題沒有證據證明已在 v0.11.0 基準中查清；先前 DISC-05 的 beam load-case schema 此次 complete files/import 可正常遷移，不代表其它元素的舊問題已結案。

Release return-to-use 與既有工程計算紙 incident closure 是兩個不同簽核；本包均不提供。必須先修正荷載共存、兩側應力及嚴格 threshold，再由工程人員確認節點與錨固等完整詳圖。任何更正 release 都不自動撤銷舊計算紙的影響。

## References / 參考資料

[1]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf "BD Code of Practice for Structural Use of Concrete 2013, 2020 Edition"
[2]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e_amendment202404.pdf "BD April 2024 amendments, Cl 6.9 and Figures 6.21 to 6.25"
[3]: https://www.housingauthority.gov.hk/common/pdf/business-partnerships/resources/concrete.pdf "September 2013 Manual for Design and Detailing of Reinforced Concrete, secondary explanation"
[4]: https://github.com/Dicky818/hk-struct-viz/blob/v0.15.1/src/engine/beamSolver.ts#L1455-L1457 "Frozen v0.15.1 beam solver, fixed nominal design loads"
[5]: https://github.com/Dicky818/hk-struct-viz/blob/v0.15.1/src/engine/transferBeamDesign.ts#L123-L206 "Frozen v0.15.1 transfer beam solver, equilibrium, governing strut and padded fail flags"
