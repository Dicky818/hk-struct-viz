# 使用警示 · Engineering advisory: v0.15.0 / v0.15.1 transfer elements

**暫停以 Transfer Beam / Transfer Plate 的專項或總 PASS（包括 A4 計算書）作工程設計判定。** 現行版可以重播教學算例，但未修正下述問題。這是審核通知，不是修復版本或工程簽署。

**Do not rely on a Transfer Beam or Transfer Plate PASS, on screen or in the A4 sheet, for design acceptance.** Existing calculations using these paths require an independent case-specific review before further use.

- **梁 Beam**：同一個 300 × 300 mm 上柱，在控制工況承受 2,400 kN。`m=1`、C50 時，柱底 26.67 MPa 高於 CCC 節點限值 22.50 MPa，也高於程式採用的墊層承壓限值 20.00 MPa。v0.15.1 的轉換梁只計 700 kN，顯示 7.78 MPa 並給予總體 PASS。兩個工況只調換次序，STM 所用支反力亦會改變。影響範圍包括用各工況的額外點荷載作用在同一轉換柱的計算。
- **板 Plate**：專項選擇「角柱」會改有效剪力系數，但仍使用閉合的內柱周界。實際自由邊須按 Cl. 6.1.5.7(h) 比較有效周界；支座反力亦取決於實際柱網及相鄰板。未確定幾何和每根柱的反力，不可由綠色標籤判定安全。

受測 Git commit [`7377333`](https://github.com/Dicky818/hk-struct-viz/commit/7377333ac3e3ece53b9acd77e1cb4e498b469531)。v0.15.0 和 v0.15.1 的兩個轉換求解器及主梁、板求解器檔案相同。請保留原 JSON 及已發出的計算書，重要工程交負責設計的 RSE 逐案覆核。普通梁、板等其他路徑不屬這份通知的測試範圍。

[屋宇署 2020 Edition，沖切有效周界](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf) · [2024 年 4 月修訂，Cl. 6.9](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e_amendment202404.pdf)。
