# v0.6.1｜梁、板、柱、牆：四組固定輸入的工程覆核

每個構件用**同一份輸入**，先獨立按力學及適用的屋宇署條文計算，再與 `v0.6.0`、`v0.6.1` 兩份實際 WebApp 求解器輸出比較。下表列控制差異；各構件的手算頁另列單位、分支、資料來源、誤差及限制。數值算例不是對整個模組、其他構件或實際工程的認證。

| 固定算例及實跑連結 | v0.6.0 實際結果 | 獨立覆核及 v0.6.1 結果 | 改了哪一步 |
|---|---|---|---|
| [Beam 梁：4 m 簡支 C60](https://dicky818.github.io/hk-struct-viz/?example=audit-beam) · [手算](beam.md) | `vc = 0.711988 MPa`；兩肢 T8 @ 200 mm | `vc = 0.815023 MPa`；兩肢 T8 @ 225 mm | 先確定有效受拉筋、深度因子及強度因子，再由 `v−vc` 計算及檢查箍筋；本例荷載及內力不變。 |
| [Slab 板：6 m 簡支 C60 單向實心板](https://dicky818.github.io/hk-struct-viz/?example=audit-slab) · [手算](slab.md) | `vc = 0.530999 MPa`，線抗剪 `PASS` | `vc = 0.557563 MPa`；`v = 0.226088 MPa`，線抗剪仍 `PASS` | 先取相關方向、截面有效深度及有錨固依據的實配受拉筋，再按**無剪力筋**分支計算，不預先取得配箍後的強度。 |
| [Column 柱：Ø600 C60 圓柱](https://dicky818.github.io/hk-struct-viz/?example=audit-column) · [手算](column.md) | 包絡所需 `Asv = 81.417 mm²`，顯示 `PASS` | 包絡需 `592.432 mm² > 157.080 mm²`，改為 **`FAIL`**。另行確認的 S1 截面需 `124.114 mm²`，局部 `PASS` | 不將包絡的剪力與另一位置的彎矩併作有利軸壓修正；先驗最小箍筋、再計 `vc`，按圓箍式求需求。S1 不取代包絡。 |
| [Wall 牆：6 m 懸臂、反向側荷載](https://dicky818.github.io/hk-struct-viz/?example=audit-wall) · [手算](wall.md) | 牆底、牆頂 `M = 0`；手選 `z = 3 m` 已算到 `−45 kN·m`，沒有列控制截面 | `max |M| = 45 kN·m`，位於 `z = 3 m`，帶符號 `M = −45 kN·m` | 先比較端點與範圍內 `V = 0` 的候選點；只改控制截面辨認及呈現，不改原本正確的平衡式，不計整牆承載力。 |

**共同規範差異。** [BD Concrete CoP 2013 (2020 Edition)，Table 6.3 印刷 p.49／PDF p.63](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=63)：註 2 的深度因子下限為 0.67（無剪力筋）或 1（已提供 Table 6.2 註 2 所需的最小箍筋）；註 3 容許 C25 以上的強度增益，採用的 `fcu` 不大於 **80 N/mm²**。這不是 Table 6.2 的 `vr` 開始改變的 **40 N/mm²**。較舊技能筆記及 C60 測例反映舊 40 MPa 假設，不能凌駕原文。新比較以原式獨立計算，不以調整容差消除差異。

## 如何重算 / Reproduce

1. 用上表進入任一算例。選「手算及修正前後」查看該算例。網頁顯示、列印及匯出均取當前輸入；修改後重新開啟算例連結可還原固定值。[四個完整 JSON 快照](../../../src/data/audit061)可直接匯入。
2. 命令列可在同一部電腦重跑兩版。`replay_audit061.mjs` **讀取兩個版本各自的 TypeScript 求解器**；不是獨立手算器。未有計算的欄位記為 `null`，不當作零。

```sh
git clone --branch v0.6.1 https://github.com/Dicky818/hk-struct-viz.git
cd hk-struct-viz
npm ci
git worktree add --detach ../hkstruct-v060 v0.6.0
(cd ../hkstruct-v060 && npm ci)
node scripts/replay_audit061.mjs ../hkstruct-v060 > before.json
node scripts/replay_audit061.mjs . > after.json
npm test && npm run build
```

[凍結的 v0.6.0 輸出](outputs/v0.6.0.json) · [v0.6.1 輸出](outputs/v0.6.1.json) · [兩版程式碼差異](https://github.com/Dicky818/hk-struct-viz/compare/v0.6.0...v0.6.1)。預期數值的獨立依據見上表四份手算，而不是這兩份 JSON 自相對比。

**獨立算稿（Python 3 標準庫，無需啟動網站）**：[梁](hand/beam.py) · [板](hand/slab.py) · [柱](hand/column.py) · [牆](../../../src/engine/__tests__/wallAudit061.reference.py)。在專案根目錄執行 `python3 docs/audits/v0.6.1/hand/beam.py` 等；牆執行 `python3 src/engine/__tests__/wallAudit061.reference.py`。瀏覽器驗收亦可重跑：安裝 Python Playwright 與 Chromium 後，執行 `python3 scripts/qa_audit061_browser.py`（本地生產包）或在其後指定 Pages URL。

**範圍**：這一輪不是第三方商用 FEA 比對、完整設計覆核或法定簽證。梁的錨固及施工詳圖、其他板型（雙向、平板沖切、密肋）、柱完整承載力曲面及整牆抗力，不因這四例吻合而獲驗證。局部 `PASS` 只代表指定判據，不能蓋過另一截面、包絡或其他失效項。
