#!/usr/bin/env python3
"""
Builds src/data/textbookData.json — the authoritative single-source textbook database
consumed identically by:
  1. Online Interactive Textbook Reader (src/components/OnlineTextbookReader.tsx)
  2. Bilingual Typst Professional Textbook PDF (scripts/build_bilingual_manual_typ.py)

Sources verified against:
  - HK Buildings Department Codes of Practice, Design Manuals & Guidelines (all 39 official titles)
  - CEDD GEO Geoguides 1–7
  - PolyU CSE30310 Design of Concrete Structures (Lectures 1–12 & reinforcement.pdf)
  - IVE CON4339 Structural Design Notes (CH1–CH7) & HKHA RC Manual 2013
"""
from __future__ import annotations

import json
import math
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT_PATH = ROOT / "src" / "data" / "textbookData.json"

BD_BASE = "https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/"
BD_INDEX = "https://www.bd.gov.hk/en/resources/codes-and-references/codes-and-design-manuals/index.html"
SUC = BD_BASE + "CoP_SUC2013e.pdf"
FND = BD_BASE + "FoundationCode2017.pdf"
DIL = BD_BASE + "DIL2011e.pdf"
WIND = BD_BASE + "WindEffects2019e.pdf"


def build_rebar_tables() -> dict:
    """Exact cross-sectional bar areas (1-12 bars), slab/wall mm2/m spacing, and 2-leg Asv/sv (PolyU Lec 8)."""
    bar_dias = [6, 8, 10, 12, 16, 20, 25, 32, 40, 50]
    bar_counts = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12]
    bar_count_areas = {}
    for d in bar_dias:
        a1 = math.pi * d * d / 4.0
        bar_count_areas[str(d)] = [round(a1, 1) if n == 1 else int(round(a1 * n)) for n in bar_counts]

    spacings = [75, 100, 125, 150, 175, 200, 225, 250, 300]
    bar_spacing_areas = {}
    for d in bar_dias:
        a1 = math.pi * d * d / 4.0
        bar_spacing_areas[str(d)] = [int(round(a1 * 1000.0 / s)) for s in spacings]

    link_dias = [6, 8, 10, 12, 16, 20, 25]
    link_spacings = [75, 100, 125, 150, 175, 200, 225, 250, 275, 300]
    link_asv_sv = {}
    for d in link_dias:
        a_two_leg = 2.0 * math.pi * d * d / 4.0
        link_asv_sv[str(d)] = [round(a_two_leg / s, 3) for s in link_spacings]

    return {
        "sourceNote": "CS2:2012 / HKCP-2013 Cl. 3.2.1 & PolyU CSE30310 Lecture 8 reinforcement.pdf（精確公式 πφ²/4；箍筋表按雙肢 2-leg Asv/sv 計算）",
        "barDiasMm": bar_dias,
        "barCounts": bar_counts,
        "barCountAreasMm2": bar_count_areas,
        "spacingsMm": spacings,
        "barSpacingAreasMm2PerM": bar_spacing_areas,
        "linkDiasMm": link_dias,
        "linkSpacingsMm": link_spacings,
        "linkTwoLegAsvOverSv": link_asv_sv,
    }


def build_bd_codes_catalogue() -> list[dict]:
    """All 39 official HK BD publications verified against bd.gov.hk."""
    items = [
        # 1. Structure (9)
        (1, "Structure", "結構", "Code of Practice for Dead and Imposed Loads 2011", "2021 Edition", "BD_CoP_DIL_2011_2021Ed", DIL, "恆載、活載、RC 容重 24.5 kN/m³（附錄 A）、樓板／樓梯荷載分類及面積／層數折減（Table 3.12）。"),
        (2, "Structure", "結構", "Code of Practice for Foundations 2017", "2024 Edition + Sep 2025 Amend. (PNAP APP-18)", "BD_CoP_FND_2017_2024Ed", FND, "岩土勘探（Ch. 3）、獨立／淺基礎承載力與沉降（Ch. 4）、樁基礎與樁承台（Ch. 5）及荷載試驗。"),
        (3, "Structure", "結構", "Code of Practice for Precast Concrete Construction 2016", "2016 Ed. + Nov 2020 & Jun 2026 Amend. (PNAP APP-174)", "BD_CoP_PCC_2016", BD_BASE + "cppcc2016e.pdf", "預製混凝土構件設計、接縫構造、整體穩健性、工地水密試驗與工廠品管審核。"),
        (4, "Structure", "結構", "Code of Practice for Structural Use of Concrete 2013", "2020 Ed. + Feb 2022, Jun 2023 & Apr 2024 Amend.", "BD_CoP_SUC_2013_2020Ed", SUC, "香港鋼筋及預應力混凝土核心設計守則（C30–C100、ULS/SLS、轉換結構、Cl. 6.7 基礎／樁承台、Cl. 6.9 STM、Ch. 8–9 細部）。"),
        (5, "Structure", "結構", "Code of Practice for Structural Use of Glass 2018", "2018 Ed. + Jul 2020 & Feb 2024 Amend.", "BD_CoP_SUG_2018", BD_BASE + "SUG2018e.pdf", "結構玻璃、夾層／強化玻璃、玻璃肋／幕牆及護欄之極限狀態設計與測試。"),
        (6, "Structure", "結構", "Code of Practice for the Structural Use of Steel 2011", "2023 Ed. + Apr 2026 Amend. (PNAP APP-168)", "BD_CoP_SUOS_2011_2023Ed", BD_BASE + "SUOS2011.pdf", "結構鋼材、高強鋼（Class 1H）、二階穩定、組合柱（HSC/HSS）及行人天橋振動設計。"),
        (7, "Structure", "結構", "Explanatory Materials to Code of Practice for the Structural Use of Steel 2011", "2011 Commentary", "BD_EM_SUOS_2011", BD_BASE + "EMSUOS2011e.pdf", "《鋼結構守則 2011》之技術背景與條文解說（非強制輔助解說）。"),
        (8, "Structure", "結構", "Code of Practice on Wind Effects in Hong Kong 2019", "2019 Ed. + Dec 2023 Amend.", "BD_CoP_WIND_2019", WIND, "香港基本風壓、地形／遮蔽／風向係數、順風／橫風／扭轉組合及幕牆風壓。"),
        (9, "Structure", "結構", "Explanatory Notes to the Code of Practice on Wind Effects in Hong Kong 2019", "2019 Commentary + Dec 2023 Amend.", "BD_EN_WIND_2019", BD_BASE + "ExplanatoryNotesWindEffects2019e.pdf", "風效守則技術註釋：24 個風荷載組合、置換高度及臨時構築物最低風壓。"),
        # 2. Site and Building Works (3)
        (10, "Site and Building Works", "地盤及建築工程", "Code of Practice for Demolition of Buildings 2004", "2004 Ed. + Sep 2016 & Oct 2023 Amend.", "BD_CoP_DEMO_2004", BD_BASE + "Demolition_e2004.pdf", "拆卸前結構勘察、臨時支撐與安全網、預應力／懸臂結構拆卸及駐地盤工程師監管。"),
        (11, "Site and Building Works", "地盤及建築工程", "Code of Practice for Site Supervision 2009", "2024 Edition", "BD_CoP_SS_2009_2024Ed", BD_BASE + "SS2009_e.pdf", "AP / RSE / RGE / RC 監工組別、T1–T5 適任技術人員、臨時工程分級覆核與塔吊安全。"),
        (12, "Site and Building Works", "地盤及建築工程", "Technical Memorandum for Supervision Plans 2009", "2009 Statutory TM (BO s. 39A)", "BD_TM_SP_2009", BD_INDEX, "《建築物條例》第 39A 條下法定監工計劃書技術備忘錄。"),
        # 3. Planning and Construction (9)
        (13, "Planning and Construction", "規劃及建造", "Code of Practice for Building Works for Lifts and Escalators 2011", "2020 Edition", "BD_CoP_LE_2011_2020Ed", BD_INDEX, "升降機井道、底坑、機房結構與自動梯開孔支承要求。"),
        (14, "Planning and Construction", "規劃及建造", "Code of Practice for Fire Safety in Buildings 2011", "2024 Edition (Consolidated Active Code)", "BD_CoP_FS_2011_2024Ed", BD_BASE + "fs_code2011.pdf", "現行綜合消防守則：耐火時效（FRR）、逃生途徑（MoE）、消防救援通道（MoA）及消防工程學方法。"),
        (15, "Planning and Construction", "規劃及建造", "Code of Practice for Fire Resisting Construction 1996", "1996 (Legacy — superseded by FS 2011)", "BD_CoP_FRC_1996", BD_INDEX, "舊樓耐火結構歷史評估參考（新工程須用 FS 2011 2024 版）。"),
        (16, "Planning and Construction", "規劃及建造", "Code of Practice for the Provision of Means of Access for Firefighting and Rescue 2004", "2004 (Legacy — superseded by FS 2011)", "BD_CoP_MoA_2004", BD_INDEX, "舊樓消防救援通道歷史參考。"),
        (17, "Planning and Construction", "規劃及建造", "Code of Practice for the Provision of Means of Escape in Case of Fire 1996", "1996 (Legacy — superseded by FS 2011)", "BD_CoP_MoE_1996", BD_INDEX, "舊樓逃生途徑歷史參考。"),
        (18, "Planning and Construction", "規劃及建造", "Code of Practice for Overall Thermal Transfer Value in Buildings 1995", "1995 Edition", "BD_CoP_OTTV_1995", BD_INDEX, "商業樓宇及酒店外殼總熱傳送值（OTTV）能源效益規定。"),
        (19, "Planning and Construction", "規劃及建造", "Code of Practice on Access for External Maintenance 2021", "2024 Edition", "BD_CoP_AEM_2021_2024Ed", BD_BASE + "cop_on_access_for_external_maintenance_2021.pdf", "外牆、幕牆、天台及冷氣機平台維修通道、預埋吊環與棚架空間規定。"),
        (20, "Planning and Construction", "規劃及建造", "Design Manual - Barrier Free Access 2008", "2025 Edition", "BD_DM_BFA_2008_2025Ed", BD_BASE + "BFA2008_e.pdf", "暢通易達無障礙設計規定（斜道、樓梯、升降機、走廊及長者友善設施）。"),
        (21, "Planning and Construction", "規劃及建造", "Design Manual on Universal Accessibility 2026", "2026 Edition", "BD_DM_UA_2026", BD_BASE + "DMUA2026e.pdf", "2026 年通用無障礙進階包容設計手冊，與 DMBFA 2008 互補。"),
        # 4. Miscellaneous (3)
        (22, "Miscellaneous", "雜項", "Code of Practice for MBIS and MWIS 2012", "2023 Edition", "BD_CoP_MBIS_MWIS_2012_2023Ed", BD_BASE + "CoP_MBIS_MWISe.pdf", "強制驗樓（MBIS）及強制驗窗（MWIS）計劃註冊檢驗人員（RI）檢驗與修葺標準。"),
        (23, "Miscellaneous", "雜項", "Code of Practice for Oil Storage Installations 1992", "1992 Edition", "BD_CoP_OSI_1992", BD_INDEX, "儲油裝置結構、圍堰防漏及消防安全設計規定。"),
        (24, "Miscellaneous", "雜項", "Guide to Fire Safety Design for Caverns 1994", "1994 Edition", "BD_GUIDE_FSDC_1994", BD_INDEX, "岩洞消防安全設計指引（配合 CEDD Geoguide 4 岩洞工程使用）。"),
        # 5. Guidelines (15)
        (25, "Guidelines", "指引", "Guidelines on Design and Construction Requirements for Energy Efficiency of Residential Buildings 2014", "2014 + Appendices III–VI", "BD_GL_EERB_2014", BD_BASE + "Guidelines_DCREERB2014e.pdf", "住宅樓宇外殼熱傳送值（RTTV）與自然通風熱舒適度（NVTC）指引。"),
        (26, "Guidelines", "指引", "General Guidelines on Minor Works Control System", "Active + Nov 2014 Addendum", "BD_GL_MWCS_GEN", BD_INDEX, "第 I／II／III 級小型工程監管制度程序與招牌檢核概覽。"),
        (27, "Guidelines", "指引", "Technical Guidelines on Minor Works Control System (2024 edition)", "2024 Ed. + Oct 2025 & Aug 2026 Amend.", "BD_GL_MWCS_TECH_2024", BD_INDEX, "各級小型工程詳細技術指引（含外牆阻燃棚網及長者友善設計修訂）。"),
        (28, "Guidelines", "指引", "Practice Guidebook for Adaptive Re-use of and A&A Works to Heritage Buildings 2012", "2021 Edition", "BD_PG_HERITAGE_2012_2021Ed", BD_BASE + "heritage_2021.pdf", "歷史建築活化及改動加建之效能為本合規與荷載論證指南。"),
        (29, "Guidelines", "指引", "Guidelines on the Design and Construction of Bamboo Scaffolds", "Rev. April 2025", "BD_GL_BAMBOO_2025", BD_BASE + "GDCBS.pdf", "竹棚架（雙排／懸空 ≤ 6 m）、鋼托架、風荷載及 > 15 m 專業工程師設計規定。"),
        (30, "Guidelines", "指引", "BD Internal Guidelines on Imposition of a Surcharge on Defaulted Works — Summary", "Active Summary", "BD_IG_SURCHARGE", BD_INDEX, "代辦業主違令建築工程徵收附加費之行政指引摘要。"),
        (31, "Guidelines", "指引", "Extract of BD Internal Guidelines on Prioritisation of Actionable UBW", "Active Extract", "BD_IG_UBW_PRIO", BD_INDEX, "天台、平台、天井、後巷及地庫僭建物執法優次指引摘錄。"),
        (32, "Guidelines", "指引", "Guidelines on Prevention of Water Seepage in New Buildings", "Active", "BD_GL_WATER_SEEPAGE", BD_BASE + "GWS.pdf", "新建樓宇防滲水施工、地庫止水帶、蓄水測試及濕區細部指引。"),
        (33, "Guidelines", "指引", "Guidelines on Maintenance and Repair of Drainage System and Sanitary Fitments", "Active", "BD_GL_DRAINAGE_MR", BD_INDEX, "排水系統及衛生設備保養維修技術指引。"),
        (34, "Guidelines", "指引", "Guide on Erection & Maintenance of Advertising Signs", "Active", "BD_GL_ADV_SIGNS", BD_INDEX, "廣告招牌豎設結構、伸出淨空及保養指引。"),
        (35, "Guidelines", "指引", "Guidelines for Identification of Abandoned or Dangerous Signboards", "Active", "BD_GL_DANG_SIGNS", BD_INDEX, "棄置或危險招牌識別與執法準則。"),
        (36, "Guidelines", "指引", "Building Maintenance Guidebook", "Active (By Chapters)", "BD_GL_BMG", BD_INDEX, "業主與物業管理樓宇保養指南（涵蓋混凝土剝落、裂縫及滲水巡檢）。"),
        (37, "Guidelines", "指引", "Introductory Guide on Greening in Buildings", "Active", "BD_GL_GREENING", BD_INDEX, "空中／平台／垂直綠化之荷載、防水、排水及抗風考量指南。"),
        (38, "Guidelines", "指引", "Guidelines for Using BIM in General Building Plans Submission 2019", "2019 Edition", "BD_GL_BIM_GBP_2019", BD_INDEX, "建築信息模擬（BIM）呈交一般建築圖則（GBP）之模型細緻度與格式指引。"),
        (39, "Guidelines", "指引", "Guidelines for Using BIM in Statutory Plan Submissions (other than GBP) 2023", "2023 Edition", "BD_GL_BIM_STAT_2023", BD_INDEX, "結構、基礎、ELS、地盤平整及拆卸等法定圖則呈交之 BIM 技術指引。"),
    ]
    return [
        {
            "no": no,
            "category": cat,
            "categoryZh": cat_zh,
            "title": title,
            "edition": ed,
            "codeId": cid,
            "url": url,
            "scopeZh": scope,
        }
        for (no, cat, cat_zh, title, ed, cid, url, scope) in items
    ]


def build_cedd_geoguides() -> list[dict]:
    gg_base = "https://www.cedd.gov.hk/eng/publications/geo/geoguides/index.html"
    return [
        {"no": 1, "title": "Geoguide 1: Guide to Retaining Wall Design", "edition": "2020 Version", "url": gg_base, "scopeZh": "陸上永久擋土牆、土壓與水壓分項係數（Tables 6–7）及淺基礎岩土承載力附錄 A。"},
        {"no": 2, "title": "Geoguide 2: Guide to Site Investigation", "edition": "2017 Version", "url": gg_base, "scopeZh": "岩土勘探規劃、淺基礎勘探深度（≥1.5B）、載荷板試驗及兩部分事實／詮釋勘探報告。"},
        {"no": 3, "title": "Geoguide 3: Guide to Rock and Soil Descriptions", "edition": "2017 Version", "url": gg_base, "scopeZh": "岩石強度、風化等級 I–VI、岩體風化帶及 SPT N／不排水抗剪強度 su 分級標準。"},
        {"no": 4, "title": "Geoguide 4: Guide to Cavern Engineering", "edition": "2nd Ed., 2018", "url": gg_base, "scopeZh": "岩洞選址與覆蓋厚（≥0.5 跨度）、Q/RMR 岩體評級、穩定性 FS≥1.5 及爆破振動準則。"},
        {"no": 5, "title": "Geoguide 5: Guide to Slope Maintenance", "edition": "4th Ed., 2023", "url": gg_base, "scopeZh": "斜坡與擋土牆例行保養檢查及 RPE(G) 工程師定期勘察（5/10 年期）指引。"},
        {"no": 6, "title": "Geoguide 6: Guide to Reinforced Fill Structure and Slope Design", "edition": "2022 Version", "url": gg_base, "scopeZh": "加筋土結構（≤20°）及加筋斜坡分項係數設計與標準規格。"},
        {"no": 7, "title": "Geoguide 7: Guide to Soil Nail Design and Construction", "edition": "2023 Version", "url": gg_base, "scopeZh": "鑽孔灌漿泥釘防腐分級（Class 1–3）、整體安全係數與拉拔／蠕變測試。"},
    ]


def build_continuous_tbeam_case_study() -> dict:
    """PolyU CSE30310 Lecture 5 Continuous 3-Span T-Beam ABCD worked case study."""
    return {
        "id": "POLYU-LEC5-ABCD",
        "titleZh": "專題實戰算例：三跨連續 T 形梁 ABCD 完整設計（PolyU CSE30310 Lecture 5）",
        "titleEn": "Case Study: Three-Span Continuous T-Beam ABCD Complete Design (PolyU CSE30310 Lecture 5)",
        "sourceNote": "來源：香港理工大學 PolyU CSE30310 Lecture 5（依 HK BD CoP Concrete 2013 Table 6.6、Cl. 5.2.1.2、Cl. 6.1.2.4、Table 6.3 與 Table 4.2 驗證）。",
        "problemZh": "三等跨連續 T 形梁 ABCD（每跨 L = 5.0 m），梁腹 bw = 300 mm、梁高 h = 650 mm，現澆板厚 hf = 180 mm，梁中心距 4.0 m c/c（淨板距單側 bi = 1850 mm），柱截面 300×300 mm。已知恆載（含自重）Gk = 80 kN/m、活載 Qk = 48.5 kN/m，混凝土 C30（fcu = 30 MPa）、主筋 Grade 500B（fy = 500 MPa）、箍筋 Grade 250（fyv = 250 MPa），暴露環境第 1 級輕微（Mild）及 1 小時耐火要求。",
        "problemEn": "Continuous three-span T-beam ABCD with equal spans L = 5.0 m, web bw = 300 mm, h = 650 mm, monolithic slab hf = 180 mm at 4.0 m c/c (clear flange distance bi = 1850 mm each side), columns 300×300 mm. Given Gk = 80 kN/m (incl. self-weight), Qk = 48.5 kN/m, C30, fy = 500 MPa, fyv = 250 MPa, Mild exposure, 1 hr FRR.",
        "givenSummary": [
            {"label": "跨度 Spans ABCD", "value": "3 × 5.00 m (等跨)"},
            {"label": "截面 Section", "value": "T-Beam bw=300 × h=650, hf=180 mm"},
            {"label": "梁距 Spacing / bi", "value": "4000 mm c/c → bi = 1850 mm"},
            {"label": "荷載 Loads", "value": "Gk = 80 kN/m, Qk = 48.5 kN/m"},
            {"label": "材料 Materials", "value": "C30, T500B, R250 links, c = 30 mm"},
            {"label": "有效深度 Effective d", "value": "d = 600 mm (d' = 50 mm)"},
        ],
        "steps": [
            {
                "stepNo": "Step 1",
                "headingZh": "極限荷載與 Table 6.6 連續梁簡化彎矩／剪力係數檢核",
                "headingEn": "Factored ULS Load & Table 6.6 Simplified Continuous Beam Coefficients",
                "summaryZh": "三跨跨差 0% ≤ 15%、均布荷載且 Qk = 48.5 ≤ Gk = 80 kN/m，完全滿足 HKCP Table 6.6 簡化係數適用條件。",
                "summaryEn": "Equal spans (<=15%), uniform load, and Qk <= Gk satisfy all three HKCP Table 6.6 applicability criteria.",
                "latex": r"w_u = 1.4(80) + 1.6(48.5) = 189.6 \approx 190\text{ kN/m},\quad F = w_u L = 950\text{ kN}",
                "typst": "w_u = 1.4(80) + 1.6(48.5) = 189.6 approx 190 \" kN/m\", quad F = w_u L = 950 \" kN\"",
                "resultBadge": "M+ = +428 / +333 kNm · M- = −523 kNm · Vmax = 570 kN",
            },
            {
                "stepNo": "Step 2",
                "headingZh": "端跨 AB／CD 跨中正彎矩設計（T 形翼緣受壓）",
                "headingEn": "End-Span AB / CD Midspan Sagging Design (Flange in Compression)",
                "summaryZh": "端跨反彎點距 l_pi = 0.85L = 4250 mm，Cl. 5.2.1.2 得 beff = 300 + 2×min(0.2×1850+0.1×4250, 0.2×4250, 1850) = 1890 mm。壓區高度 s = 60 mm < hf = 180 mm，中性軸位於翼緣內，直接按寬度 bf 單筋計算。",
                "summaryEn": "With l_pi = 0.85L = 4250 mm, Cl. 5.2.1.2 yields beff = 1890 mm. Stress block depth s = 60 mm < hf = 180 mm (lies wholly within the flange).",
                "latex": r"K = \frac{428\times 10^6}{1890\times 600^2\times 30} = 0.021 \Rightarrow z = 0.95d = 570\text{ mm},\quad A_s = \frac{428\times 10^6}{0.87\times 500\times 570} = 1726\text{ mm}^2",
                "typst": "K = (428 times 10^6)/(1890 times 600^2 times 30) = 0.021 => z = 0.95 d = 570 \" mm\", quad A_s = (428 times 10^6)/(0.87 times 500 times 570) = 1726 \" mm\"^2",
                "resultBadge": "底筋 Provide 4T25 (1963 mm²) · 中跨 BC 3T25 (1473 mm²)",
            },
            {
                "stepNo": "Step 3",
                "headingZh": "內支座 B／C 負彎矩設計（頂部翼緣受拉 → 按矩形梁 bw = 300 mm 雙筋設計）",
                "headingEn": "Interior Support B / C Hogging Design (Flange in Tension → Doubly Reinforced Rectangular bw)",
                "summaryZh": "支座處負彎矩使頂部板翼緣受拉開裂，僅底部 300 mm 梁腹受壓！K = 0.1614 > K' = 0.156，須配置受壓鋼筋 As'（可直接延伸跨中底筋穿過支座滿足），頂部配置 6T25 抗負彎矩。",
                "summaryEn": "Hogging tension cracks the top flange so compression acts only in web bw = 300 mm. Since K = 0.1614 > K' = 0.156, compression steel As' is required (supplied by extending bottom span bars past supports).",
                "latex": r"K = \frac{523\times 10^6}{300\times 600^2\times 30} = 0.1614 > 0.156 \Rightarrow A_s' = \frac{(0.1614-0.156)(30)(300)(600^2)}{0.87(500)(550)} = 74\text{ mm}^2,\; A_s = 2573\text{ mm}^2",
                "typst": "K = (523 times 10^6)/(300 times 600^2 times 30) = 0.1614 > 0.156 => A'_s = ((0.1614 - 0.156) times 30 times 300 times 600^2)/(0.87 times 500 times 550) = 74 \" mm\"^2, quad A_s = 2573 \" mm\"^2",
                "resultBadge": "頂筋 Provide 6T25 (2945 mm²) + 底部貫通 2T25 (982 mm²)",
            },
            {
                "stepNo": "Step 4",
                "headingZh": "內支座抗剪壓潰檢核、名義箍筋與 Table 6.3 抗剪配筋（R250）",
                "headingEn": "Support Shear Crushing Check, Nominal Links & Table 6.3 Shear Links",
                "summaryZh": "支座 B 外側剪力 V = 0.60F = 570 kN，名義剪應力 v = 3.17 MPa < min(0.8√30, 7.0) = 4.38 MPa（無腹板壓潰）。跨中按 vr = 0.4 MPa 配 R10@270；支座 B 處配合 6T25（100As/bd = 1.64%，vc = 0.80 MPa）加密至 R12@125（或改用 T10@150）。",
                "summaryEn": "At support B (V = 570 kN), v = 3.17 MPa < 4.38 MPa (no crushing). Midspan nominal links R10@270 (vr = 0.4 MPa); near support B with 6T25 (rho = 1.64%, vc = 0.80 MPa), intensify to R12@125 (or Grade 500 T10@150).",
                "latex": r"v = \frac{570\times 10^3}{300\times 600} = 3.17\text{ MPa} < 4.38\text{ MPa},\quad \frac{A_{sv}}{s_v} = \frac{300(v_d - 0.80)}{0.87\times 250}",
                "typst": "v = (570 times 10^3)/(300 times 600) = 3.17 \" MPa\" < 4.38 \" MPa\", quad A_(s v)/s_v = (300 (v_d - 0.80))/(0.87 times 250)",
                "resultBadge": "腹板 OK · 跨中 R10@250 · 內支座 R12@125 (或 T10@150)",
            },
        ],
        "loadableBeamInputs": {
            "supportType": "continuous",
            "spanCount": 3,
            "spanM": 5.0,
            "spanMode": "equal",
            "leftSupport": "pinned",
            "rightSupport": "pinned",
            "sectionType": "t-beam",
            "flangeWidthMode": "auto",
            "flangeWidthMm": 1890,
            "flangeThicknessMm": 180,
            "slabClearDistMm": 1850,
            "widthMm": 300,
            "depthMm": 650,
            "coverMm": 30,
            "fcu": 30,
            "mainSteelGrade": "500B",
            "linkSteelGrade": "250",
            "mainBarDia": 25,
            "compBarDia": 25,
            "linkDia": 10,
            "asProvMode": "auto",
            "mainBarCount": 6,
            "compBarCount": 2,
            "includeSelfWeight": False,
            "gkExtra": 80.0,
            "qk": 48.5,
            "tdlShape": "symmetric",
            "tdlGkPeak": 0,
            "tdlQkPeak": 0,
            "pointLoadGk": 0,
            "pointLoadQk": 0,
            "pointLoadPosM": 2.5,
            "axialNk": 0,
            "redistributionPct": 10,
            "exposureCondition": 1,
            "lapCondition": "standard",
        },
    }


def build_chapters() -> list[dict]:
    return [
        {
            "id": "ch1-fundamentals",
            "number": "1",
            "partZh": "第一篇：香港極限狀態理論與材料基準",
            "partEn": "Part I: HK Limit State Philosophy & Material Mechanics",
            "titleZh": "極限狀態設計哲學、荷載分項係數與材料本構",
            "titleEn": "Limit State Philosophy, Partial Safety Factors & Material Models",
            "subtitleZh": "對標 HKCP-2013 第 2–3 章、CoP DIL 2011 與 PolyU CSE30310 Lectures 1–2",
            "subtitleEn": "Aligned with HKCP-2013 Ch. 2–3, CoP DIL 2011 & PolyU CSE30310 Lectures 1–2",
            "learningObjectivesZh": [
                "掌握承載力極限狀態（ULS）與正常使用極限狀態（SLS）的分項安全係數體系（γf 與 γm）。",
                "理解香港屋宇署高強混凝土三級分段規則（≤C45、C45–C70、C70–C100）及簡化矩形應力塊（0.45 fcu, 0.9x）推導。",
                "釐清 HKStructViz 誠實狀態判定（PASS / WARN / FAIL / NOT_ASSESSED / BLOCKED）與註冊結構工程師（RSE）法定責任界線。",
            ],
            "learningObjectivesEn": [
                "Apply ULS and SLS partial safety factors (γf and γm) per HKCP-2013 Table 2.1 and Table 2.2.",
                "Derive the simplified rectangular stress block (0.45 fcu, 0.9x) and HK's three concrete strength tiers up to C100.",
                "Interpret HKStructViz fail-closed status gates (PASS, WARN, FAIL, NOT_ASSESSED, BLOCKED) alongside RSE statutory duties.",
            ],
            "keyClauses": [
                {"code": "CoP Concrete 2013", "clause": "Table 2.1 & Table 2.2", "descZh": "荷載與材料分項安全係數（γG=1.4, γQ=1.6, γmc=1.50, γms=1.15）", "descEn": "Load and material partial factors", "pdfUrl": SUC + "#page=26"},
                {"code": "CoP Concrete 2013", "clause": "Cl. 3.1.5 & Fig. 3.8–3.9", "descZh": "混凝土與鋼筋設計應力—應變曲線及高強極限壓應變 εcu", "descEn": "Design stress-strain curves & ultimate strain", "pdfUrl": SUC + "#page=34"},
                {"code": "CoP DIL 2011", "clause": "Appendix A & Table 3.12", "descZh": "鋼筋混凝土容重 24.5 kN/m³ 與多層活載折減", "descEn": "RC unit weight 24.5 kN/m³ & storey live-load reduction", "pdfUrl": DIL + "#page=35"},
            ],
            "diagramId": "stress-block",
            "diagramCaptionZh": "圖 1.1：香港混凝土作業守則（Fig. 3.8 / Fig. 6.1）截面應變平面假設、拋物線—矩形本構與簡化等效矩形應力塊（0.45 fcu、高度 0.9x）。",
            "diagramCaptionEn": "Fig. 1.1: Plane-sections strain compatibility, parabolic-rectangular curve, and simplified rectangular stress block (0.45 fcu, depth 0.9x) per HKCP-2013 Fig. 3.8 & Fig. 6.1.",
            "sections": [
                {
                    "id": "ch1-s1-lsd",
                    "headingZh": "1.1 極限狀態法與荷載組合（Table 2.1）",
                    "headingEn": "1.1 Limit State Design & Load Combinations (Table 2.1)",
                    "paragraphsZh": [
                        "香港《混凝土結構作業守則 2013（2020 版）》採用以機率可靠度為基礎的極限狀態設計法。任何鋼筋混凝土構件必須同時滿足承載力極限狀態（ULS：抗彎、抗剪、壓彎、沖切與整體穩定）以及正常使用極限狀態（SLS：撓度跨厚比、裂縫寬度與耐久性保護層）。",
                        "設計荷載以特徵荷載乘以荷載分項係數 γf 得出；材料設計強度則以特徵強度除以材料分項係數 γm（混凝土受彎壓 γm = 1.50、鋼筋 γm = 1.15、混凝土抗剪 γm = 1.25）。依 CoP DIL 2011 附錄 A，香港鋼筋混凝土容重規定為 24.5 kN/m³（不同於英標舊習 24.0 kN/m³）。",
                    ],
                    "paragraphsEn": [
                        "HKCP-2013 adopts a semi-probabilistic Limit State Design framework requiring concurrent verification of Ultimate Limit States (flexure, shear, axial-moment interaction, punching, stability) and Serviceability Limit States (deflection, crack width, durability).",
                        "Design actions scale characteristic loads by γf (1.4Gk + 1.6Qk for gravity ULS), while design resistances divide characteristic strengths by γm (1.50 concrete flexure, 1.15 steel, 1.25 concrete shear). Per CoP DIL 2011 Appendix A, HK reinforced concrete unit weight is 24.5 kN/m³.",
                    ],
                    "equations": [
                        {
                            "eqNo": "Eq. 1.1",
                            "labelZh": "重力基本組合（ULS）",
                            "labelEn": "Gravity ULS Combination",
                            "latex": r"W_d = 1.4 G_k + 1.6 Q_k \quad (\text{重力＋風載: } 1.2 G_k + 1.2 Q_k + 1.2 W_k)",
                            "typst": "W_d = 1.4 G_k + 1.6 Q_k quad (\"重力＋風載: \" 1.2 G_k + 1.2 Q_k + 1.2 W_k)",
                        },
                        {
                            "eqNo": "Eq. 1.2",
                            "labelZh": "設計材料強度",
                            "labelEn": "Design Material Strengths",
                            "latex": r"f_{cd} = \frac{0.67 f_{cu}}{\gamma_{mc}} \approx 0.447 f_{cu} \approx 0.45 f_{cu}, \qquad f_{yd} = \frac{f_y}{1.15} \approx 0.87 f_y",
                            "typst": "f_(c d) = (0.67 f_(c u))/gamma_(m c) approx 0.45 f_(c u), quad f_(y d) = f_y / 1.15 approx 0.87 f_y",
                        },
                    ],
                    "tables": [
                        {
                            "captionZh": "表 1.1：香港 HKCP-2013 高強混凝土三級分段設計參數（Cl. 3.1.5 & Cl. 6.1.2.4）",
                            "captionEn": "Table 1.1: HKCP-2013 Three Concrete Strength Tiers (Cl. 3.1.5 & Cl. 6.1.2.4)",
                            "headers": ["強度等級 fcu (MPa)", "應力塊係數 λ", "極限壓應變 εcu", "最大中性軸 x/d", "單筋界限 K' (≤10% 調幅)", "允許彎矩調幅"],
                            "rows": [
                                ["C30 – C45", "0.90", "0.0035", "0.50", "0.156", "≤ 30%"],
                                ["C50 – C60", "0.80", "0.0035", "0.40", "0.120", "≤ 20%"],
                                ["C60 – C70", "0.80", "0.0035 − 0.00006√(fcu−60)", "0.40", "0.120", "≤ 20%"],
                                ["C70 – C100", "0.72", "0.0035 − 0.00006√(fcu−60)", "0.33", "0.094", "0%（嚴禁調幅）"],
                            ],
                        }
                    ],
                    "callouts": [
                        {
                            "kind": "cop",
                            "titleZh": "香港獨有規定：切勿套用英標 BS 8110 舊常數",
                            "titleEn": "Hong Kong Code Distinction vs. BS 8110",
                            "bodyZh": "香港 HKCP-2013 將混凝土剪應力上限提升至 min(0.8√fcu, 7.0 MPa)（BS 8110 為 5.0 MPa），且當 fcu > 40 MPa 時最小箍筋抗剪項須按 vr = 0.4(min(fcu,80)/40)^(2/3) 放大；超過 C70 嚴禁任何彎矩調幅並強制收緊 x/d ≤ 0.33。",
                            "bodyEn": "HKCP-2013 raises the maximum shear stress cap to min(0.8√fcu, 7.0 MPa) (vs. BS 8110 5.0 MPa), scales minimum link resistance vr = 0.4(min(fcu,80)/40)^(2/3) above C40, and forbids moment redistribution above C70 with x/d <= 0.33.",
                            "clauseRef": "HKCP-2013 Cl. 6.1.2.4–6.1.2.5 & Table 6.2 Note 2",
                            "pdfUrl": SUC + "#page=60",
                        }
                    ],
                }
            ],
        },
        {
            "id": "ch2-durability-detailing-sls",
            "number": "2",
            "partZh": "第一篇：香港極限狀態理論與材料基準",
            "partEn": "Part I: HK Limit State Philosophy & Material Mechanics",
            "titleZh": "耐久性保護層、握裹錨固搭接與裂縫寬度控制",
            "titleEn": "Durability Cover, Bond/Anchorage/Laps & Direct Crack Width Control",
            "subtitleZh": "對標 HKCP-2013 Section 4, 7 & 8 與 PolyU CSE30310 Lectures 5 & 7（Wave B 實作模組）",
            "subtitleEn": "Aligned with HKCP-2013 Sections 4, 7 & 8 and PolyU CSE30310 Lectures 5 & 7",
            "learningObjectivesZh": [
                "按 Table 4.1–4.2 依暴露環境（第 1–5 級及儲水結構）決定最小保護層厚度、最低混凝土強度等級與最大水膠比。",
                "依 Cl. 8.4.4 與 Table 8.3–8.4 計算極限握裹應力 fbu（注意 fcu ≤ 60 MPa 上限）、受拉／受壓錨固長度及 1.0×／1.4×／2.0× 搭接係數。",
                "運用 Cl. 7.2 Eq. 7.1–7.2(a) 直接計算正常使用階段表面裂縫寬度 wk 並對照 Table 7.1 限值（0.3 mm / 0.2 mm）。",
            ],
            "learningObjectivesEn": [
                "Select nominal cover, minimum concrete grade, and max w/c ratio from Table 4.1–4.2 for Exposure Conditions 1–5.",
                "Compute bond stress fbu (with fcu capped at 60 MPa), anchorage length KA·φ, and tension/compression lap multipliers per Cl. 8.4.4 & 8.7.3.",
                "Evaluate flexural surface crack width wk using Eq. 7.1–7.2(a) with long-term Ec,eff = Ec,28/2 against Table 7.1 limits (0.3 / 0.2 mm).",
            ],
            "keyClauses": [
                {"code": "CoP Concrete 2013", "clause": "Cl. 4.2.3 & Table 4.1–4.2", "descZh": "暴露環境分級、最小保護層與最低混凝土等級（pp. 27–29）", "descEn": "Exposure classes & durability nominal cover", "pdfUrl": SUC + "#page=43"},
                {"code": "CoP Concrete 2013", "clause": "Cl. 7.2 Eq. 7.1–7.2(a) & Table 7.1", "descZh": "表面裂縫寬度直接計算公式與 0.3 / 0.2 mm 限值（pp. 103–105）", "descEn": "Direct surface crack width calculation & limits", "pdfUrl": SUC + "#page=118"},
                {"code": "CoP Concrete 2013", "clause": "Cl. 8.4.4, 8.7.3 & Table 8.3–8.4", "descZh": "握裹應力係數 β、受拉／受壓錨固與搭接長度（pp. 119–123）", "descEn": "Bond stress, anchorage & lap length multipliers", "pdfUrl": SUC + "#page=133"},
            ],
            "sections": [
                {
                    "id": "ch2-s1-cover",
                    "headingZh": "2.1 耐久性保護層與最低混凝土等級（Table 4.2）",
                    "headingEn": "2.1 Durability Nominal Cover & Minimum Grade (Table 4.2)",
                    "paragraphsZh": [
                        "保護層厚度（c_nom，量至最外層鋼筋含箍筋）同時受三大準則控制：(1) 環境耐久性（Table 4.2）、(2) 鋼筋握裹傳力（主筋淨保護層 ≥ 主筋直徑 φ，即對箍筋外緣 ≥ φ − φv）及 (3) 耐火時效（Cl. 4.3）。香港近海高濕環境下，第 3 級（嚴重鹽霧）強制最低 C40（保護層 50 mm），第 4 級（海水潮差）強制最低 C50（保護層 55 mm）。",
                    ],
                    "paragraphsEn": [
                        "Nominal cover to all reinforcement (including links) must satisfy the governing maximum of: (1) Table 4.2 durability cover, (2) Cl. 4.2.4.1 bond cover (clear cover to bar >= bar diameter), and (3) Cl. 4.3 fire resistance cover. Hong Kong coastal severe exposure (Cond. 3) requires at least C40 (50 mm), and tidal seawater exposure (Cond. 4) requires at least C50 (55 mm).",
                    ],
                    "tables": [
                        {
                            "captionZh": "表 2.1：HKCP-2013 Table 4.2 正常骨料（20 mm）最小保護層（mm，量至箍筋外緣）",
                            "captionEn": "Table 2.1: HKCP-2013 Table 4.2 Minimum Nominal Cover (mm, incl. links, 20 mm agg.)",
                            "headers": ["暴露環境 Exposure", "C30 (w/c≤0.65)", "C35 (w/c≤0.60)", "C40 (w/c≤0.55)", "C45 (w/c≤0.45)", "C50 (w/c≤0.40)", "≥C55 (w/c≤0.35)"],
                            "rows": [
                                ["Cond. 1 輕微 Mild（樓板）", "30", "25", "25", "25", "25", "25"],
                                ["Cond. 1 輕微 Mild（梁／柱／牆）", "30", "30", "30", "25", "25", "25"],
                                ["Cond. 2 中等 Moderate", "40", "35", "35", "30", "30", "30"],
                                ["Cond. 3 嚴重 Severe（≥C40）", "—", "—", "50", "45", "45", "45"],
                                ["Cond. 4 極嚴重 Very Severe（≥C50）", "—", "—", "—", "—", "55", "50"],
                            ],
                        }
                    ],
                },
                {
                    "id": "ch2-s2-bond-lap",
                    "headingZh": "2.2 握裹應力、基本錨固與搭接長度（Cl. 8.4.4 & Cl. 8.7.3）",
                    "headingEn": "2.2 Ultimate Bond Stress, Anchorage & Lap Lengths (Cl. 8.4.4 & 8.7.3)",
                    "paragraphsZh": [
                        "鋼筋與混凝土之間的極限握裹應力 fbu 隨混凝土強度平方根增長，但 HKCP Cl. 8.4.4 明確規定計算握裹應力時 fcu 上限為 60 N/mm²（即使採用 C70–C100 高強混凝土亦不得超計）。帶肋鋼筋（Type 2, T500）之 β 值為受拉 0.50、受壓 0.63；光圓鋼筋（R250）為受拉 0.28、受壓 0.35。",
                        "依 Cl. 8.7.3，受拉搭接長度在一般底筋區域取 1.0 L_anc；若位於頂部澆築區（頂部混凝土易泌水致握裹折減，且頂面保護層 < 2φ）或角隅／密排區（側向保護層 < 2φ 或淨距 < max(75 mm, 6φ)），須乘以 1.4 倍；同時滿足兩者則須乘以 2.0 倍。所有搭接長度均不得少於 max(15φ, 300 mm)，受壓搭接則固定取 1.25 倍受壓錨固長度。",
                    ],
                    "paragraphsEn": [
                        "Ultimate anchorage bond stress scales with sqrt(fcu), strictly capped at fcu = 60 MPa per Cl. 8.4.4 even for C70–C100 concrete. For Type 2 deformed bars (T500), β = 0.50 in tension and 0.63 in compression (Plain R250: 0.28 / 0.35).",
                        "Per Cl. 8.7.3, tension laps use 1.0× L_anc in standard zones, 1.4× in top-cast or tight corner zones, and 2.0× when both apply, subject to an absolute floor of max(15φ, 300 mm). Compression laps require 1.25× compression anchorage length.",
                    ],
                    "equations": [
                        {
                            "eqNo": "Eq. 2.1",
                            "labelZh": "極限握裹應力與基本錨固長度",
                            "labelEn": "Bond Stress & Basic Anchorage Length",
                            "latex": r"f_{bu} = \beta\sqrt{\min(f_{cu},\,60)}, \qquad L_{\mathrm{anc}} = \frac{0.87 f_y}{4 f_{bu}}\phi = K_A \phi",
                            "typst": "f_(b u) = beta sqrt(min(f_(c u), 60)), quad L_(\"anc\") = (0.87 f_y)/(4 f_(b u)) phi = K_A phi",
                        },
                        {
                            "eqNo": "Eq. 2.2",
                            "labelZh": "受拉與受壓搭接長度",
                            "labelEn": "Tension & Compression Lap Length",
                            "latex": r"L_{\mathrm{lap,t}} = \max\!\left(k_{\mathrm{lap}}\,L_{\mathrm{anc,t}},\; 15\phi,\; 300\text{ mm}\right),\qquad k_{\mathrm{lap}}\in\{1.0,\,1.4,\,2.0\}",
                            "typst": "L_(\"lap,t\") = max(k_(\"lap\") L_(\"anc,t\"), 15 phi, 300 \" mm\"), quad k_(\"lap\") in {1.0, 1.4, 2.0}",
                        },
                    ],
                },
                {
                    "id": "ch2-s3-crack",
                    "headingZh": "2.3 表面裂縫寬度直接驗算（Cl. 7.2 Eq. 7.1–7.2a）",
                    "headingEn": "2.3 Direct Surface Crack Width Calculation (Cl. 7.2 Eq. 7.1–7.2a)",
                    "paragraphsZh": [
                        "除滿足 Cl. 9.2.1.4 鋼筋間距視作滿足規則外，PolyU CSE30310 Lecture 7 強調工程師應掌握 HKCP Eq. 7.1 直接裂縫計算方法，尤其用於大跨梁、深保護層或儲水結構（Table 7.1 限值 0.2 mm；一般環境 0.3 mm）。計算採用正常使用彎矩（1.0Gk + 1.0Qk）、長期有效彈性模量 Ec,eff = Ec,28 / 2 求解開裂中性軸 x，並以受拉剛化效應修正平均表面應變 εm。",
                    ],
                    "paragraphsEn": [
                        "Beyond deemed-to-satisfy bar spacing rules, engineers directly compute flexural surface crack width wk under unfactored service moments using long-term concrete modulus Ec,eff = Ec,28 / 2. HKCP Table 7.1 limits wk to 0.3 mm for Exposure Conditions 1–4 and 0.2 mm for water-retaining structures.",
                    ],
                    "equations": [
                        {
                            "eqNo": "Eq. 7.1",
                            "labelZh": "HKCP 直接表面裂縫寬度",
                            "labelEn": "HKCP Surface Crack Width",
                            "latex": r"w_k = \frac{3\,a_{cr}\,\varepsilon_m}{1 + 2\left(\dfrac{a_{cr} - c_{\min}}{h - x}\right)} \le \begin{cases}0.3\text{ mm} & \text{一般 RC}\\0.2\text{ mm} & \text{儲水結構}\end{cases}",
                            "typst": "w_k = (3 a_(c r) epsilon_m)/(1 + 2 ((a_(c r) - c_min)/(h - x))) <= cases(0.3 \" mm (一般 RC)\", 0.2 \" mm (儲水結構)\")",
                        },
                        {
                            "eqNo": "Eq. 7.2(a)",
                            "labelZh": "考慮受拉剛化之平均應變",
                            "labelEn": "Average Strain with Tension Stiffening",
                            "latex": r"\varepsilon_m = \varepsilon_1 - \frac{b_t (h - x)(a' - x)}{3 E_s A_s (d - x)}, \qquad \varepsilon_1 = \frac{f_s}{E_s}\frac{a' - x}{d - x}",
                            "typst": "epsilon_m = epsilon_1 - (b_t (h - x)(a' - x))/(3 E_s A_s (d - x)), quad epsilon_1 = f_s / E_s (a' - x)/(d - x)",
                        },
                    ],
                },
            ],
        },
        {
            "id": "ch3-beam",
            "number": "3",
            "partZh": "第二篇：鋼筋混凝土構件設計與 35 算例精解",
            "partEn": "Part II: Reinforced Concrete Element Design & 35 Verified Worked Examples",
            "titleZh": "鋼筋混凝土梁、翼緣 T/L 梁與轉換梁設計",
            "titleEn": "Reinforced Concrete Beams, Flanged T/L-Beams & Transfer Beams",
            "subtitleZh": "涵蓋 Cl. 5.2.1.2 有效翼緣、Cl. 6.1.2.4 抗彎、Table 6.3 抗剪、Cl. 6.9 壓拉桿及 BM1–BM5 + PolyU ABCD 算例",
            "subtitleEn": "Covering Cl. 5.2.1.2 Flanges, Cl. 6.1.2.4 Flexure, Table 6.3 Shear, Cl. 6.9 STM, BM1–BM5 & PolyU ABCD",
            "learningObjectivesZh": [
                "區分單筋與雙筋矩形梁設計（K ≤ K' 與 K > K'），並精確檢核高強混凝土下受壓鋼筋是否屈服（Fig. 3.9 應變相容）。",
                "掌握 T 形與 L 形梁有效翼緣寬度 beff（Eq. 5.1–5.3）與兩類中性軸狀態（0.9x ≤ hf 與 0.9x > hf），並避免自重雙重計算。",
                "運用 Table 6.3 混凝土抗剪強度 vc、最小箍筋 vr 與 Cl. 6.9 深轉換梁壓拉桿（STM）進行全流程設計。",
            ],
            "learningObjectivesEn": [
                "Design singly and doubly reinforced beams (K vs. K'), checking compression-steel yielding via strain compatibility.",
                "Apply Cl. 5.2.1.2 effective flange width beff (Eq. 5.1–5.3) and differentiate neutral axis in flange vs. web.",
                "Design shear reinforcement per Table 6.3 and deep transfer beams via Cl. 6.9 strut-and-tie modeling.",
            ],
            "keyClauses": [
                {"code": "CoP Concrete 2013", "clause": "Cl. 5.2.1.2 Eq. 5.1–5.3", "descZh": "T/L 形梁有效翼緣寬度 beff 與 l_pi 反彎點距", "descEn": "Effective flange width for T/L beams", "pdfUrl": SUC + "#page=50"},
                {"code": "CoP Concrete 2013", "clause": "Cl. 6.1.2.4", "descZh": "梁抗彎簡化公式（K、z ≤ 0.95d、雙筋與實配 Mu 嚴格平衡）", "descEn": "Beam flexural design & exact Mu equilibrium", "pdfUrl": SUC + "#page=58"},
                {"code": "CoP Concrete 2013", "clause": "Cl. 6.1.2.5 & Table 6.2–6.3", "descZh": "腹板壓潰上限 7.0 MPa、vc 計算與箍筋設計", "descEn": "Shear web crushing, vc & link design", "pdfUrl": SUC + "#page=62"},
                {"code": "CoP Concrete 2013", "clause": "Cl. 5.5 & Cl. 6.9 (Apr 2024)", "descZh": "轉換梁壓拉桿（STM）斜壓桿、節點區承壓與腹板 0.25% 腰筋", "descEn": "Transfer beam STM strut/node & web steel", "pdfUrl": SUC + "#page=99"},
            ],
            "diagramId": "flanged-beam",
            "diagramCaptionZh": "圖 3.1：T 形梁／L 形梁有效翼緣幾何參數（bw, hf, bi, beff）及壓區位於翼緣內（0.9x ≤ hf）與進入腹板（0.9x > hf）之雙重應力分布。",
            "diagramCaptionEn": "Fig. 3.1: T/L-beam effective flange width parameters (Cl. 5.2.1.2) and neutral axis stress-block regimes (0.9x <= hf vs. 0.9x > hf).",
            "elementKey": "beam",
            "exampleIds": ["BM1", "BM2", "BM3", "BM4", "BM5"],
            "sections": [
                {
                    "id": "ch3-s1-flexure",
                    "headingZh": "3.1 矩形梁與翼緣梁抗彎平衡（Cl. 6.1.2.4）",
                    "headingEn": "3.1 Rectangular & Flanged Flexural Equilibrium (Cl. 6.1.2.4)",
                    "paragraphsZh": [
                        "當彎矩係數 K = M / (b d² fcu) ≤ K' 時為單筋截面；內力臂 z 受上限 0.95d 約束。求解實際配置鋼筋 As,prov 所能提供之極限抗彎承載力 Mu 時，HKStructViz 嚴格按截面軸力平衡（Cc + Cs = T）重新反求真實中性軸深度 x_prov 與受壓筋應變 εsc，而非沿用設計彎矩內力臂線性放大，確保高配筋或 C80 高強梁之承載力保守無誤（例如 BM1 嚴格為 307.30 kN·m，BM4 檢出受壓筋未屈服 fsc = 428.7 MPa）。",
                    ],
                    "paragraphsEn": [
                        "When K = M / (b d² fcu) <= K', the section is singly reinforced with lever arm z capped at 0.95d. To evaluate provided moment capacity Mu_cap, HKStructViz re-solves exact section force equilibrium (Cc + Cs = T) for the actual provided steel, explicitly checking compression steel yielding via εsc.",
                    ],
                    "equations": [
                        {
                            "eqNo": "Eq. 3.1",
                            "labelZh": "單筋抗彎係數與內力臂",
                            "labelEn": "Singly Reinforced K and Lever Arm z",
                            "latex": r"K = \frac{M}{b d^2 f_{cu}} \le K', \qquad z = d\left(0.5 + \sqrt{0.25 - \frac{K}{0.9}}\right) \le 0.95 d, \qquad A_s = \frac{M}{0.87 f_y z}",
                            "typst": "K = M/(b d^2 f_(c u)) <= K', quad z = d(0.5 + sqrt(0.25 - K/0.9)) <= 0.95 d, quad A_s = M/(0.87 f_y z)",
                        },
                        {
                            "eqNo": "Eq. 3.2",
                            "labelZh": "T/L 形梁有效翼緣寬度（Cl. 5.2.1.2）",
                            "labelEn": "Effective Flange Width (Eq. 5.1–5.3)",
                            "latex": r"b_{\mathrm{eff}} = b_w + \sum b_{\mathrm{eff},i} \le b, \qquad b_{\mathrm{eff},i} = \min\!\left(0.2 b_i + 0.1 l_{pi},\; 0.2 l_{pi},\; b_i\right)",
                            "typst": "b_(\"eff\") = b_w + sum b_(\"eff\",i) <= b, quad b_(\"eff\",i) = min(0.2 b_i + 0.1 l_(p i), 0.2 l_(p i), b_i)",
                        },
                    ],
                },
                {
                    "id": "ch3-s2-shear",
                    "headingZh": "3.2 混凝土抗剪強度 Table 6.3 與箍筋桁架設計",
                    "headingEn": "3.2 Concrete Shear Resistance Table 6.3 & Link Truss Design",
                    "paragraphsZh": [
                        "依據 45° 桁架類比，剪力由混凝土骨料咬合與銷栓作用（vc）及受拉箍筋（Asv/sv）共同承擔。HKStructViz 全站 8 個構件求解器均統一調用正規函式 evaluateTable63Vc：受拉配筋率 ρ = 100As/(bvd) 限幅 [0.15%, 3.0%]；尺寸係數 (400/d)^0.25 具合格最小箍筋時下限為 1.0、無箍筋構件（板／基礎／樓梯／樁承台）下限為 0.67；高強混凝土修正係數 (min(fcu, 80)/25)^(1/3) 依 Note 3 上限 80 MPa。",
                    ],
                    "paragraphsEn": [
                        "Shear resistance combines concrete contribution vc and link truss tension Asv/sv. All 8 solvers share canonical evaluateTable63Vc: reinforcement ratio bounded to [0.15%, 3.0%], size factor floor 1.0 with qualifying links (0.67 without links), and high-strength factor capped at fcu = 80 MPa per Table 6.3 Note 3.",
                    ],
                    "equations": [
                        {
                            "eqNo": "Eq. 3.3",
                            "labelZh": "Table 6.3 混凝土設計抗剪強度 vc",
                            "labelEn": "Table 6.3 Concrete Design Shear Stress vc",
                            "latex": r"v_c = \frac{0.79}{\gamma_m}\left(\frac{100 A_s}{b_v d}\right)^{1/3}\left(\frac{400}{d}\right)^{1/4}\left(\frac{\min(f_{cu},\,80)}{25}\right)^{1/3}, \qquad \frac{A_{sv}}{s_v} \ge \frac{b_v(v - v_c)}{0.87 f_{yv}}",
                            "typst": "v_c = 0.79 / gamma_m ((100 A_s)/(b_v d))^(1/3) (400/d)^(1/4) (min(f_(c u), 80)/25)^(1/3), quad A_(s v)/s_v >= (b_v (v - v_c))/(0.87 f_(y v))",
                        }
                    ],
                    "callouts": [
                        {
                            "kind": "caution",
                            "titleZh": "自重翼緣寬度勿與設計有效寬度 beff 混用",
                            "titleEn": "Do Not Confuse Self-Weight Width with Design beff",
                            "bodyZh": "Cl. 5.2.1.2 計算之 beff 僅用於抗彎剛度與受壓翼緣設計，並不代表梁實際承擔自重的樓板寬度。若樓板自重已計入外加恆載 Gk，切勿重複疊加翼緣自重！",
                            "bodyEn": "Effective flange width beff governs flexural compression only—not physical tributary self-weight. Never double-count slab self-weight already included in Gk.",
                        }
                    ],
                },
            ],
        },
        {
            "id": "ch4-column",
            "number": "4",
            "partZh": "第二篇：鋼筋混凝土構件設計與 35 算例精解",
            "partEn": "Part II: Reinforced Concrete Element Design & 35 Verified Worked Examples",
            "titleZh": "鋼筋混凝土柱、雙向壓彎 N–M 互制與二階效應",
            "titleEn": "RC Columns: Biaxial N–M Interaction, Slenderness & Second-Order Effects",
            "subtitleZh": "對標 HKCP-2013 Cl. 6.2.1、Table 6.10–6.11、Eq. 6.53–6.58 與 PolyU CSE30310 Lectures 8–9（算例 CL1–CL5）",
            "subtitleEn": "Aligned with HKCP-2013 Cl. 6.2.1, Table 6.10–6.11, Eq. 6.53–6.58 & PolyU Lectures 8–9 (CL1–CL5)",
            "learningObjectivesZh": [
                "按 Table 6.10–6.11 判定端支承約束（Condition 1–4）、計算有效高度係數 β 及長細比 le/h（短柱 vs 長細柱）。",
                "運用應變相容纖維積分求解柱 N–M 承載力包絡曲線、Eq. 6.53 雙向彎矩放大係數 β 及長細柱附加彎矩 Madd。",
                "依 Cl. 9.5 & Cl. 9.9.2 核對柱縱筋率（0.8%–4%）、軸壓比限值 Ncr ≤ 0.75（Eq. 9.6）及邊界箍筋約束間距。",
            ],
            "learningObjectivesEn": [
                "Determine end conditions (1–4), effective length factor β, and stocky vs. slender classification per Table 6.10–6.11.",
                "Construct exact strain-compatibility N–M interaction curves, biaxial moment amplification (Eq. 6.53), and slender Madd.",
                "Check longitudinal steel limits (0.8%–4%), ductility axial ratio Ncr (Eq. 9.6), and transverse confinement detailing.",
            ],
            "keyClauses": [
                {"code": "CoP Concrete 2013", "clause": "Cl. 6.2.1.1 & Table 6.10–6.11", "descZh": "有支撐／無支撐柱端支承條件 1–4 與有效高度係數 β", "descEn": "End conditions 1–4 & effective height factor β", "pdfUrl": SUC + "#page=79"},
                {"code": "CoP Concrete 2013", "clause": "Cl. 6.2.1.3 Eq. 6.53", "descZh": "雙向偏心壓彎等價單向設計彎矩（Mx' / My'）", "descEn": "Biaxial bending equivalent moment Eq. 6.53", "pdfUrl": SUC + "#page=83"},
                {"code": "CoP Concrete 2013", "clause": "Cl. 6.2.1.4 & Eq. 6.54–6.57", "descZh": "長細柱撓度 au、修正係數 K 與附加二階彎矩 Madd = N·au", "descEn": "Slender column deflection au & Madd", "pdfUrl": SUC + "#page=84"},
                {"code": "CoP Concrete 2013", "clause": "Cl. 9.5 & Cl. 9.9.2 (Apr 2024)", "descZh": "柱縱筋限值、軸壓比約束區與 Fig. 9.5 橫向箍筋詳圖", "descEn": "Column ductility & transverse confinement", "pdfUrl": SUC + "#page=149"},
            ],
            "diagramId": "column-interaction",
            "diagramCaptionZh": "圖 4.1：鋼筋混凝土柱軸力—彎矩（N–M）承載力包絡曲線，標示軸壓控制區、平衡破壞點（Nb, Mb）、受拉控制區及長細柱二階附加彎矩路徑。",
            "diagramCaptionEn": "Fig. 4.1: RC column N–M interaction envelope highlighting compression-controlled, balanced (Nb, Mb), tension-controlled zones, and second-order Madd trajectory.",
            "elementKey": "column",
            "exampleIds": ["CL1", "CL2", "CL3", "CL4", "CL5"],
            "sections": [
                {
                    "id": "ch4-s1-nm",
                    "headingZh": "4.1 短柱／長細柱分界、最小偏心與 N–M 嚴格應變相容",
                    "headingEn": "4.1 Slenderness Classification, Minimum Eccentricity & N–M Strain Compatibility",
                    "paragraphsZh": [
                        "有支撐柱當 lex/h 與 ley/b 均 < 15 時屬短柱（無支撐柱門檻為 < 10）；否則必須計入長細附加彎矩 Madd = N·au（au = βa K h）。HKCP 規定任何柱在設計時均須包含至少 e_min = min(0.05h, 20 mm) 的施工最小偏心。",
                        "在圓形及矩形柱斷面上，HKStructViz 以精確離散混凝土條帶與每根鋼筋座標進行完整應變相容積分，直接求出包絡面上之精確需求能力比 DCR，且嚴格執行 Fail-Closed 邊界紀律（原始 DCR > 1.0000 即使為 1.00005 亦一律判 FAIL，絕不靠四捨五入蒙混過關）。",
                    ],
                    "paragraphsEn": [
                        "Braced columns are stocky when both lex/h and ley/b < 15 (unbraced < 10); slender columns add second-order Madd = N·au. Every column check enforces minimum eccentricity e_min = min(0.05h, 20 mm).",
                        "HKStructViz integrates exact concrete strips and discrete bar coordinates across rectangular and circular sections, strictly classifying any exact DCR > 1.0 as FAIL without display-rounding masking.",
                    ],
                    "equations": [
                        {
                            "eqNo": "Eq. 4.1",
                            "labelZh": "長細柱二階附加彎矩（Cl. 6.2.1.4）",
                            "labelEn": "Slender Column Second-Order Moment",
                            "latex": r"M_{\mathrm{add}} = N a_u = N \cdot \beta_a K h, \qquad \beta_a = \frac{1}{2000}\left(\frac{l_e}{b'}\right)^2, \qquad K = \frac{N_{uz} - N}{N_{uz} - N_{\mathrm{bal}}} \le 1.0",
                            "typst": "M_(\"add\") = N a_u = N beta_a K h, quad beta_a = 1/2000 (l_e / b')^2, quad K = (N_(u z) - N)/(N_(u z) - N_(\"bal\")) <= 1.0",
                        },
                        {
                            "eqNo": "Eq. 4.2",
                            "labelZh": "軸壓增強柱抗剪（Eq. 6.58a–c）",
                            "labelEn": "Axial-Enhanced Column Shear",
                            "latex": r"v'_c = v_c + 0.6 \frac{N V h}{A_c M} \quad (\text{受壓軸力增強，並受 } v_{\max} \text{ 約束})",
                            "typst": "v'_c = v_c + 0.6 (N V h)/(A_c M)",
                        },
                    ],
                }
            ],
        },
        {
            "id": "ch5-slab",
            "number": "5",
            "partZh": "第二篇：鋼筋混凝土構件設計與 35 算例精解",
            "partEn": "Part II: Reinforced Concrete Element Design & 35 Verified Worked Examples",
            "titleZh": "單向板、雙向板、無梁板沖切與轉換板設計",
            "titleEn": "One-Way, Two-Way, Flat-Slab Punching & Transfer Plate Design",
            "subtitleZh": "對標 HKCP-2013 Cl. 6.1.3–6.1.5、Table 6.13–6.14、D2-SLAB-01 三階段沖切與 PolyU Lectures 7–8（算例 SL1–SL5）",
            "subtitleEn": "Aligned with HKCP-2013 Cl. 6.1.3–6.1.5, Table 6.13–6.14, D2-SLAB-01 & PolyU Lectures 7–8 (SL1–SL5)",
            "learningObjectivesZh": [
                "掌握單向板、雙向板（Table 6.13 彎矩係數與 Table 6.14 邊緣剪力）、肋形／華夫板及無梁板之受力機制與撓度跨厚比控制。",
                "熟練無梁板與轉換板之柱周壓剪 u0 與 1.5d 周邊沖切（Eq. 6.40–6.43、Fig. 6.14 6d 範圍開孔射線扣減與托板外緣檢核）。",
                "理解高層建築樓板橫隔（Diaphragm）傳力角色與 Cl. 5.5 / Cl. 6.9 厚轉換板三維壓拉桿檢核界線。",
            ],
            "learningObjectivesEn": [
                "Design one-way, two-way (Table 6.13/6.14), ribbed/waffle, and flat slabs including span/depth deflection control.",
                "Verify punching shear at column face u0 and 1.5d perimeter (Eq. 6.40–6.43), Fig. 6.14 opening deduction, and drop-panel outer checks.",
                "Recognise diaphragm load-path behaviour and Cl. 5.5 / Cl. 6.9 transfer plate 3D STM scope boundaries.",
            ],
            "keyClauses": [
                {"code": "CoP Concrete 2013", "clause": "Cl. 6.1.3 & Table 6.13–6.14", "descZh": "雙向簡支／約束矩形板彎矩與支座線剪力係數", "descEn": "Two-way slab moment & edge shear coefficients", "pdfUrl": SUC + "#page=70"},
                {"code": "CoP Concrete 2013", "clause": "Cl. 6.1.5.7 Eq. 6.40–6.43 & Fig. 6.14–6.15", "descZh": "不平衡彎矩係數 Veff、開孔 6d 射線扣減與多圈沖切", "descEn": "Unbalanced moment Veff & Fig. 6.14 opening deduction", "pdfUrl": SUC + "#page=74"},
                {"code": "CoP Concrete 2013", "clause": "Cl. 7.3.4 & Table 7.3–7.4", "descZh": "樓板基本跨厚比與受拉筋應力修正係數", "descEn": "Span/depth ratio & tension steel modification", "pdfUrl": SUC + "#page=121"},
            ],
            "diagramId": "shear-truss",
            "diagramCaptionZh": "圖 5.1：45° 抗剪桁架類比、柱周沖切錐（u0 柱面壓剪與 1.5d 臨界沖切周長 u1）及 Fig. 6.14 開孔射線扣減示意。",
            "diagramCaptionEn": "Fig. 5.1: 45° shear truss analogy, punching shear critical perimeters (column face u0 and 1.5d perimeter u1), and Fig. 6.14 radial opening shadow deduction.",
            "elementKey": "slab",
            "exampleIds": ["SL1", "SL2", "SL3", "SL4", "SL5"],
            "sections": [
                {
                    "id": "ch5-s1-punching",
                    "headingZh": "5.1 沖切剪力、不平衡彎矩與 6d 開孔扣減（Eq. 6.40–6.43）",
                    "headingEn": "5.1 Punching Shear, Unbalanced Moment & 6d Opening Deduction",
                    "paragraphsZh": [
                        "無梁板與轉換板常受沖切剪力主控。必須同時檢核柱面周長 u0 處之最大名義剪應力（v_max ≤ min(0.8√fcu, 7.0 MPa)），以及距柱面 1.5d 處臨界周長 u1 之設計剪應力 v1 = Veff / (u1 d) ≤ vc（若超出 vc 則須按 Cl. 6.1.5.7 設置抗沖切筋並向外擴圈檢核至 u_out）。",
                        "若柱邊 6d 範圍內設有管井或開孔，HKCP Fig. 6.14 要求從柱中心向開孔邊緣繪製切線，將被遮蔽的臨界周長段由 u1 中扣除（若開孔寬度超限或存在多開孔重疊，HKStructViz 會即時標示 NOT_ASSESSED 防止假 PASS）。",
                    ],
                    "paragraphsEn": [
                        "Flat slabs and transfer plates are typically governed by punching shear at both column face u0 (v_max <= min(0.8√fcu, 7.0 MPa)) and critical perimeter u1 at 1.5d (v1 = Veff / (u1 d)).",
                        "Openings within 6d of the column face reduce effective u1 by radial shadow projection per Fig. 6.14; multiple or oversized openings fail closed to NOT_ASSESSED.",
                    ],
                    "equations": [
                        {
                            "eqNo": "Eq. 5.1",
                            "labelZh": "有效沖切剪力與周長剪應力（Eq. 6.40–6.43）",
                            "labelEn": "Effective Punching Shear & Stress",
                            "latex": r"V_{\mathrm{eff}} = V_t\left(1 + \frac{1.5 M_t}{V_t x}\right) \;\text{或簡化係數 }1.15/1.40, \qquad v = \frac{V_{\mathrm{eff}}}{u_{\mathrm{eff}}\,d}",
                            "typst": "V_(\"eff\") = V_t (1 + (1.5 M_t)/(V_t x)), quad v = V_(\"eff\") / (u_(\"eff\") d)",
                        }
                    ],
                }
            ],
        },
        {
            "id": "ch6-wall",
            "number": "6",
            "partZh": "第二篇：鋼筋混凝土構件設計與 35 算例精解",
            "partEn": "Part II: Reinforced Concrete Element Design & 35 Verified Worked Examples",
            "titleZh": "鋼筋混凝土結構牆與剪力牆設計",
            "titleEn": "Reinforced Concrete Structural Walls & Shear Walls",
            "subtitleZh": "對標 HKCP-2013 Cl. 5.2.1.1(e)、Cl. 6.2.2、Cl. 9.6 / 9.9.3 與 PolyU Lecture 9（算例 WL1–WL5）",
            "subtitleEn": "Aligned with HKCP-2013 Cl. 5.2.1.1(e), Cl. 6.2.2, Cl. 9.6 / 9.9.3 & PolyU Lecture 9 (WL1–WL5)",
            "learningObjectivesZh": [
                "區分結構牆（L/t > 4）與柱（L/t ≤ 4）之法定幾何門檻（Cl. 5.2.1.1(e)）。",
                "理解懸臂剪力牆面內內力包絡（包含內部 V = 0 極值截面）、24 層纖維面內 N–M 應變相容及面內抗剪（Table 6.3）。",
                "掌握香港高層剪力牆之延性軸壓比 Ncr（Eq. 9.8）、牆端邊界約束構件需求及雙面豎筋／水平筋最小配筋率（Cl. 9.6）。",
            ],
            "learningObjectivesEn": [
                "Apply the statutory L/t > 4 wall classification gate (Cl. 5.2.1.1(e)) vs. columns.",
                "Evaluate cantilever wall internal force envelopes (including interior V = 0 extrema), 24-layer in-plane N–M strain compatibility, and in-plane shear.",
                "Check ductility axial load ratio Ncr (Eq. 9.8), boundary element triggers, and Cl. 9.6 minimum vertical/horizontal steel ratios.",
            ],
            "keyClauses": [
                {"code": "CoP Concrete 2013", "clause": "Cl. 5.2.1.1(e)", "descZh": "結構牆定義門檻 L/t > 4（L/t = 4 屬柱非牆）", "descEn": "Wall definition threshold L/t > 4", "pdfUrl": SUC + "#page=50"},
                {"code": "CoP Concrete 2013", "clause": "Cl. 6.2.2 & Table 6.15", "descZh": "牆身短／長細分界、軸壓承載力與面內彎剪驗算", "descEn": "Wall slenderness, axial & in-plane N–M/shear", "pdfUrl": SUC + "#page=87"},
                {"code": "CoP Concrete 2013", "clause": "Cl. 9.6 & Cl. 9.9.3.1 Eq. 9.8", "descZh": "牆豎筋／水平筋最小配筋率與延性軸壓比 Ncr ≤ 0.75", "descEn": "Wall minimum steel & ductility ratio Ncr", "pdfUrl": SUC + "#page=151"},
            ],
            "elementKey": "wall",
            "exampleIds": ["WL1", "WL2", "WL3", "WL4", "WL5"],
            "sections": [
                {
                    "id": "ch6-s1-wall",
                    "headingZh": "6.1 懸臂剪力牆平衡極值、24 層面內 N–M 與牆端約束",
                    "headingEn": "6.1 Cantilever Equilibrium Extrema, 24-Layer In-Plane N–M & Boundary Confinement",
                    "paragraphsZh": [
                        "剪力牆為香港高層樓宇的核心抗側力體系。當頂部水平力 P 與牆身均布水平力 q 方向相反時，最大彎矩未必發生於牆底，而可能出現在牆內 V(z) = 0 處；HKStructViz 自動枚舉牆底、牆頂及內部零剪力候選截面。",
                        "截面承載力採用 24 層混凝土與雙面豎筋纖維模型求解面內 N–M 曲線，同時校核 Table 6.3 面內抗剪與 Eq. 9.8 延性軸壓比 Ncr（當 Ncr > 0.40 時觸發牆端邊界約束構件提示，Ncr > 0.75 則直接 FAIL）。",
                    ],
                    "paragraphsEn": [
                        "Shear walls form the primary lateral resisting system in Hong Kong high-rise buildings. HKStructViz evaluates base, top, and interior zero-shear extrema alongside a 24-layer in-plane N–M fibre section, Table 6.3 in-plane shear, and Eq. 9.8 axial load ratio Ncr.",
                    ],
                    "equations": [
                        {
                            "eqNo": "Eq. 6.1",
                            "labelZh": "剪力牆面內彎矩極值與延性軸壓比",
                            "labelEn": "Wall Shear Zero & Ductility Axial Ratio",
                            "latex": r"V(z) = P + q(H - z) = 0 \Rightarrow z^* = H + \frac{P}{q}, \qquad N_{cr} = \frac{N}{0.45 f_{cu} A_c} \le 0.75",
                            "typst": "V(z) = P + q(H - z) = 0 => z^* = H + P/q, quad N_(c r) = N / (0.45 f_(c u) A_c) <= 0.75",
                        }
                    ],
                }
            ],
        },
        {
            "id": "ch7-staircase",
            "number": "7",
            "partZh": "第二篇：鋼筋混凝土構件設計與 35 算例精解",
            "partEn": "Part II: Reinforced Concrete Element Design & 35 Verified Worked Examples",
            "titleZh": "鋼筋混凝土樓梯梯板設計",
            "titleEn": "Reinforced Concrete Staircase Flight & Landing Design",
            "subtitleZh": "對標 HKCP-2013 Cl. 6.6.1–6.6.2、Eq. 6.70、Table 6.3 與 Table 7.3–7.4（算例 ST1–ST5）",
            "subtitleEn": "Aligned with HKCP-2013 Cl. 6.6.1–6.6.2, Eq. 6.70, Table 6.3 & Table 7.3–7.4 (ST1–ST5)",
            "learningObjectivesZh": [
                "將斜向梯腰板自重（t / cos θ）與三角形踏步平均厚度（r / 2）正確換算至水平投影線荷載。",
                "掌握 Cl. 6.6.1.3 簡支梯段與 Eq. 6.70 整體現澆含平台有效跨度 l_eff 計算，以及局部切面彎矩 M、剪力 V 與軸力 N 分解。",
                "檢核梯板無箍筋抗剪（Table 6.3）、跨厚比撓度（含 Cl. 6.6.2.1 樓梯寬跨 +15% 獎勵）、橫向分布筋及陰角防拉脫交叉錨固。",
            ],
            "learningObjectivesEn": [
                "Convert inclined waist slab thickness (t / cos θ) and step triangles (r / 2) to horizontal projection loads.",
                "Compute effective span l_eff for simply supported flights (Cl. 6.6.1.3) and monolithic landings (Eq. 6.70).",
                "Verify slab shear without links, deflection with Cl. 6.6.2.1 +15% flight stiffness bonus, transverse steel, and re-entrant corner detailing.",
            ],
            "keyClauses": [
                {"code": "CoP Concrete 2013", "clause": "Cl. 6.6.1.3 & Eq. 6.70", "descZh": "樓梯有效水平跨度 l_eff（單梯段與整體現澆含上下平台）", "descEn": "Staircase effective horizontal span", "pdfUrl": SUC + "#page=94"},
                {"code": "CoP Concrete 2013", "clause": "Cl. 6.6.2.1 & Table 7.3–7.4", "descZh": "樓梯撓度跨厚比與梯段占跨長 ≥60% 之 +15% 剛度折減", "descEn": "Stair deflection & +15% flight stiffness bonus", "pdfUrl": SUC + "#page=95"},
                {"code": "CoP Concrete 2013", "clause": "Cl. 8.4.4", "descZh": "梯段與平台陰角受拉主筋交叉錨固防混凝土保護層拉脫", "descEn": "Re-entrant corner crossing anchorage detailing", "pdfUrl": SUC + "#page=133"},
            ],
            "elementKey": "staircase",
            "exampleIds": ["ST1", "ST2", "ST3", "ST4", "ST5"],
            "sections": [
                {
                    "id": "ch7-s1-stair",
                    "headingZh": "7.1 水平投影自重換算、局部切面內力與陰角防拉脫詳圖",
                    "headingEn": "7.1 Horizontal Projection Weight, Local Cut Actions & Re-entrant Corner Detailing",
                    "paragraphsZh": [
                        "樓梯梯板傾斜角 θ = arctan(r / g)。每平方米水平投影之梯板及踏步混凝土自重為 24.5 × (t / cos θ + r / 2)。任意水平位置 x 處之豎向剪力 Fv = RL − wu x 須投影至斜板局部軸線：局部剪力 V = Fv cos θ、局部軸壓 N = +Fv sin θ（下端受壓、上端受拉）。",
                        "當梯板底部受拉筋轉折進入平台板陰角時，切忌以單根 L 形連續彎折筋繞過內角，否則拉力合力將把內角混凝土保護層拉裂脫落！必須將兩方向底筋分別延長伸入受壓區達 Cl. 8.4.4 完整受拉錨固長度 L_anc。",
                    ],
                    "paragraphsEn": [
                        "Projected concrete self-weight per horizontal square metre equals 24.5 × (t / cos θ + r / 2). At any horizontal cut x, vertical shear Fv resolves into local waist-slab shear V = Fv cos θ and axial force N = +Fv sin θ.",
                        "At re-entrant stair-to-landing corners, never bend a continuous tension bar around the inside corner—extend and cross both bars into compression concrete by full tension anchorage L_anc per Cl. 8.4.4.",
                    ],
                    "equations": [
                        {
                            "eqNo": "Eq. 7.1s",
                            "labelZh": "梯板水平投影自重與局部軸力分解",
                            "labelEn": "Stair Projected Self-Weight & Local Resolution",
                            "latex": r"g_{sw} = 24.5\left(\frac{t}{\cos\theta} + \frac{r}{2}\right), \qquad V = F_v\cos\theta, \qquad N = +F_v\sin\theta",
                            "typst": "g_(s w) = 24.5 (t / cos theta + r / 2), quad V = F_v cos theta, quad N = +F_v sin theta",
                        }
                    ],
                }
            ],
        },
        {
            "id": "ch8-pad-footing",
            "number": "8",
            "partZh": "第二篇：鋼筋混凝土構件設計與 35 算例精解",
            "partEn": "Part II: Reinforced Concrete Element Design & 35 Verified Worked Examples",
            "titleZh": "獨立基礎設計（雙向偏心、抗彎、單向剪與沖切）",
            "titleEn": "Reinforced Concrete Pad Footing Design",
            "subtitleZh": "對標 CoP Foundations 2017 (2024 Ed. + Sep 2025) Ch. 4、HKCP-2013 Cl. 6.7 & CEDD Geoguide 1–3（算例 PF1–PF5）",
            "subtitleEn": "Aligned with CoP Foundations 2017 Ch. 4, HKCP-2013 Cl. 6.7 & CEDD Geoguides 1–3 (PF1–PF5)",
            "learningObjectivesZh": [
                "嚴格區分地基承壓檢核（SLS，未分項荷載與毛／淨承載力 qa 基準）與結構抗彎／抗剪／沖切檢核（ULS，分項淨反力）。",
                "掌握基底雙向偏心壓力分布與受拉開裂重分布（無拉應力接觸區迭代）及傾覆／滑移穩定安全係數（FOS ≥ 1.5）。",
                "精確檢核柱面彎矩、距柱面 1.0d 單向剪力（無箍筋尺寸係數下限 0.67）及距柱面 1.5d 周邊沖切（Eq. 6.42–6.43 扣減基礎範圍內淨反力）。",
            ],
            "learningObjectivesEn": [
                "Strictly separate SLS soil bearing verification (unfactored gross/net qa) from ULS structural flexure, one-way shear, and punching.",
                "Handle biaxial eccentric footing pressures, no-tension cracked contact redistribution, and sliding/overturning FOS >= 1.5.",
                "Check column-face bending, 1.0d one-way shear (0.67 unlinked size floor), and 1.5d punching shear (deducting upward pressure inside perimeter).",
            ],
            "keyClauses": [
                {"code": "CoP Foundations 2017", "clause": "Cl. 4.2–4.4.1 & Cl. 2.5.4", "descZh": "淺基礎容許地基承載力、沉降與傾覆／滑移安全係數", "descEn": "Shallow foundation bearing, settlement & stability", "pdfUrl": FND + "#page=45"},
                {"code": "CoP Concrete 2013", "clause": "Cl. 6.7.2 & Cl. 6.1.5.7", "descZh": "獨立基礎柱面抗彎、1.0d 單向剪與 1.5d 沖切", "descEn": "Pad footing flexure, 1.0d shear & 1.5d punching", "pdfUrl": SUC + "#page=97"},
                {"code": "CoP Concrete 2013", "clause": "Table 9.1", "descZh": "基礎底筋雙向最小配筋率 0.13% bh（T500）", "descEn": "Minimum footing tension steel 0.13% bh", "pdfUrl": SUC + "#page=147"},
            ],
            "elementKey": "pad-footing",
            "exampleIds": ["PF1", "PF2", "PF3", "PF4", "PF5"],
            "sections": [
                {
                    "id": "ch8-s1-pad",
                    "headingZh": "8.1 SLS 與 ULS 嚴格分離及岩土依據 Fail-Closed 守衛",
                    "headingEn": "8.1 Strict SLS vs. ULS Separation & Fail-Closed Geotechnical Guard",
                    "paragraphsZh": [
                        "獨立基礎最常見的工程錯誤是誤用 ULS 分項荷載對照 SLS 容許地基承載力 qa，或在未確認岩土勘探報告（GI）前隨意假定 qa。HKStructViz 強制要求提供明確的 qa 與毛／淨（gross/net）基準；若欠缺或匯入舊檔未填寫 qa，系統立刻封鎖為 BLOCKED，絕不默認假設數值。",
                    ],
                    "paragraphsEn": [
                        "Bearing pressure must always be verified using unfactored SLS loads against GI-substantiated allowable bearing pressure qa (explicitly declared gross or net). Missing qa triggers Fail-Closed BLOCKED.",
                    ],
                    "equations": [
                        {
                            "eqNo": "Eq. 8.1",
                            "labelZh": "雙向偏心基底壓力與 1.5d 淨沖切剪力",
                            "labelEn": "Biaxial Footing Pressure & 1.5d Net Punching Force",
                            "latex": r"q = \frac{N_{\mathrm{tot}}}{L_x L_y}\left(1 \pm \frac{6 e_x}{L_x} \pm \frac{6 e_y}{L_y}\right) \le q_a, \qquad V_{p,1.5d} = N_{\mathrm{ULS}} - q_{u,\mathrm{avg}} A_{1.5d}",
                            "typst": "q = N_(\"tot\") / (L_x L_y) (1 plus.minus (6 e_x)/L_x plus.minus (6 e_y)/L_y) <= q_a, quad V_(p,1.5d) = N_(\"ULS\") - q_(u,\"avg\") A_(1.5d)",
                        }
                    ],
                }
            ],
        },
        {
            "id": "ch9-pile-cap",
            "number": "9",
            "partZh": "第二篇：鋼筋混凝土構件設計與 35 算例精解",
            "partEn": "Part II: Reinforced Concrete Element Design & 35 Verified Worked Examples",
            "titleZh": "鋼筋混凝土樁承台設計（桁架類比與 0.2φ 增強抗剪）",
            "titleEn": "Reinforced Concrete Pile Cap Design (Truss Analogy & 0.2φ Shear)",
            "subtitleZh": "對標 HKCP-2013 Cl. 6.7.3、Fig. 6.19、CoP Foundations 2017 Ch. 5 與 IVE CON4339 CH7（算例 PC1–PC5）",
            "subtitleEn": "Aligned with HKCP-2013 Cl. 6.7.3, Fig. 6.19, CoP Foundations 2017 Ch. 5 & IVE CH7 (PC1–PC5)",
            "learningObjectivesZh": [
                "掌握 2 樁深梁式、3 樁等邊切角三角形與 4 樁矩形剛性承台之 SLS/ULS 單樁反力分配及拉力樁 Fail-Closed 封鎖規則。",
                "應用 Cl. 6.7.3.2 桁架類比公式（T = FuL/4d、FuL/9d、FuL/8d）及樁距 L/φ > 3 時底筋集中於 1.5φ 拉力帶之構造要求。",
                "精確執行柱周 u0 壓剪、距樁內緣 0.2φ 處臨界截面增強抗剪（Fig. 6.19：2 樁 2d/av、3/4 樁 1.5d/av）及 L/φ > 3 條件式 1.5d 沖切檢核。",
            ],
            "learningObjectivesEn": [
                "Compute rigid-cap SLS/ULS pile reactions for 2-, 3-, and 4-pile caps and enforce Fail-Closed blocking on tension/uplift piles.",
                "Apply Cl. 6.7.3.2 truss tension formulas (FuL/4d, FuL/9d, FuL/8d) and 1.5φ band concentration rules when L/φ > 3.",
                "Verify column-face shear u0, Fig. 6.19 critical shear at 0.2φ inside pile face with enhancement, and conditional 1.5d punching when L/φ > 3.",
            ],
            "keyClauses": [
                {"code": "CoP Concrete 2013", "clause": "Cl. 6.7.3.1–6.7.3.2", "descZh": "樁承台桁架類比、拉力帶集中與 Table 9.1 最小底筋", "descEn": "Pile cap truss analogy & tension band concentration", "pdfUrl": SUC + "#page=98"},
                {"code": "CoP Concrete 2013", "clause": "Cl. 6.7.3.3 & Fig. 6.19", "descZh": "0.2φ 臨界剪力截面、av 增強係數（2d/av 與 1.5d/av）及 ±0.3φ 沖切插值", "descEn": "0.2φ shear section, av enhancement & punching", "pdfUrl": SUC + "#page=99"},
                {"code": "CoP Foundations 2017", "clause": "Chapter 5", "descZh": "單樁容許承載力 P_allow、岩土／試樁依據與群樁間距", "descEn": "Pile allowable capacity & spacing requirements", "pdfUrl": FND + "#page=52"},
            ],
            "elementKey": "pile-cap",
            "exampleIds": ["PC1", "PC2", "PC3", "PC4", "PC5"],
            "sections": [
                {
                    "id": "ch9-s1-pilecap",
                    "headingZh": "9.1 空間桁架拉力、0.2φ 剪力增強帶與條件式沖切",
                    "headingEn": "9.1 3D Truss Tension, 0.2φ Shear Enhancement Band & Conditional Punching",
                    "paragraphsZh": [
                        "承台屬典型 D 區深構件，柱荷載透過斜向混凝土壓桿傳遞至樁頂，並由底層受拉鋼筋拉桿平衡。當樁距比 L/φ > 3 時，僅樁心寬度 3φ 範圍內的混凝土可獲短剪跨增強（2d/av 或 1.5d/av），其餘區域只取基本 vc，且必須額外檢核柱周 1.5d 沖切（樁心落於距柱面 1.5d 外緣 ±0.3φ 過渡帶內按線性比例扣減）。",
                    ],
                    "paragraphsEn": [
                        "Pile caps act as D-region truss members transferring column load via inclined concrete struts balanced by bottom tension ties. When L/φ > 3, shear enhancement (2d/av or 1.5d/av) is limited to 3φ strips centred on piles and 1.5d punching around the column becomes mandatory.",
                    ],
                    "equations": [
                        {
                            "eqNo": "Eq. 9.1",
                            "labelZh": "2 / 3 / 4 樁承台桁架拉力與 0.2φ 剪跨",
                            "labelEn": "2/3/4-Pile Truss Tension & 0.2φ Shear Span",
                            "latex": r"T_2 = \frac{F_u L}{4d},\quad T_3 = \frac{F_u L}{9d},\quad T_4 = \frac{F_u L}{8d}, \qquad a_v = x_{\mathrm{pile}} - \frac{c}{2} - 0.3\phi",
                            "typst": "T_2 = (F_u L)/(4 d), quad T_3 = (F_u L)/(9 d), quad T_4 = (F_u L)/(8 d), quad a_v = x_(\"pile\") - c/2 - 0.3 phi",
                        }
                    ],
                }
            ],
        },
        {
            "id": "ch10-project-transfer",
            "number": "10",
            "partZh": "第三篇：整體結構傳力路徑、預應力導論與工程附錄",
            "partEn": "Part III: Global Load Paths, Pre-stressed Concrete Intro & Engineering Appendices",
            "titleZh": "多層工程模型傳力路徑、風荷載與一鍵構件接力",
            "titleEn": "Multi-Storey Gravity & Wind Load Path and Element Handoff",
            "subtitleZh": "對標 CoP DIL 2011 Table 3.12、CoP Wind 2019 (+ Dec 2023) 與 Project Workspace",
            "subtitleEn": "Aligned with CoP DIL 2011 Table 3.12, CoP Wind 2019 (+ Dec 2023) & Project Workspace",
            "learningObjectivesZh": [
                "建立「樓板 → 次梁 → 主梁 → 柱（含 Table 3.12 多層活載折減）→ 獨立基礎／樁承台」的貫通荷載傳遞模型。",
                "理解香港《風效守則 2019（含 2023 年 12 月修訂）》參考風壓 q_z、形狀係數與門式剛架反彎點柱端風彎矩估算。",
                "善用 HKStructViz「工程模型 Project」一鍵傳送至梁、柱、樓板、獨立基礎與樁承台，並核對合併工程總報告。",
            ],
            "learningObjectivesEn": [
                "Trace gravity tributary load paths from slab to beam, multi-storey column (with Table 3.12 reduction), and pad footing / pile cap.",
                "Apply HK Wind Code 2019 reference pressures and portal-frame lateral wind moment distribution.",
                "Use HKStructViz Project handoffs cleanly across Beam, Column, Slab, Pad Footing, and Pile Cap.",
            ],
            "keyClauses": [
                {"code": "CoP DIL 2011", "clause": "Table 3.12", "descZh": "承重柱與基礎之多層外加活荷載折減係數（最高 40%）", "descEn": "Multi-storey imposed load reduction", "pdfUrl": DIL + "#page=25"},
                {"code": "CoP Wind 2019", "clause": "Cl. 3–6 & Dec 2023 Amend.", "descZh": "參考風壓剖面、地形／遮蔽修正與層間總風剪力", "descEn": "Reference wind pressure & storey shear", "pdfUrl": WIND + "#page=18"},
            ],
            "elementKey": "project",
            "sections": [
                {
                    "id": "ch10-s1-loadpath",
                    "headingZh": "10.1 重力從屬面積傳力與香港多層活載折減",
                    "headingEn": "10.1 Tributary Gravity Load Path & HK Storey Live-Load Reduction",
                    "paragraphsZh": [
                        "高層建築底層柱與基礎不必假設全部樓層同時出現滿載活荷載。依 CoP DIL 2011 Table 3.12，承擔 2 至 10 層以上普通用途樓面之柱及基礎可享 10% 至 40% 的外加荷載折減（儲物倉庫、機房及重型設備區不得折減）。在 Project Workspace 中，可將計算得出之柱底特徵恆載 Gk、折減活載 Qk 與風彎矩直接傳送至「獨立基礎」或「樁承台」（並保留岩土 qa / P_allow Fail-Closed 守衛）。",
                    ],
                    "paragraphsEn": [
                        "CoP DIL 2011 Table 3.12 permits 10%–40% imposed load reductions on columns and foundations supporting multiple general-occupancy floors (excluding storage/plant rooms). Project Workspace transfers characteristic Gk, reduced Qk, and wind moments straight into Pad Footing or Pile Cap while preserving Fail-Closed geotechnical guards.",
                    ],
                    "equations": [
                        {
                            "eqNo": "Eq. 10.1",
                            "labelZh": "柱底特徵軸力與多層活載折減",
                            "labelEn": "Column Base Characteristic Axial Load with Reduction",
                            "latex": r"N_{G,k} = \sum_{i=1}^{n_s} G_{k,i}, \qquad N_{Q,k,\mathrm{red}} = \left(1 - R_{\mathrm{Table\,3.12}}\right)\sum_{i=1}^{n_s} Q_{k,i}",
                            "typst": "N_(G,k) = sum_(i=1)^(n_s) G_(k,i), quad N_(Q,k,\"red\") = (1 - R_(\"Table 3.12\")) sum_(i=1)^(n_s) Q_(k,i)",
                        }
                    ],
                }
            ],
        },
        {
            "id": "ch11-prestressed-intro",
            "number": "11",
            "partZh": "第三篇：整體結構傳力路徑、預應力導論與工程附錄",
            "partEn": "Part III: Global Load Paths, Pre-stressed Concrete Intro & Engineering Appendices",
            "titleZh": "預應力混凝土結構設計導論（專章簡介）",
            "titleEn": "Introduction to Pre-stressed Concrete Design (Textbook Overview)",
            "subtitleZh": "對標 PolyU CSE30310 Lectures 11–12 與 HKCP-2013 Section 12（下一大版本獨立互動構件預告）",
            "subtitleEn": "Aligned with PolyU CSE30310 Lectures 11–12 & HKCP-2013 Section 12 (Preview for Future Interactive Module)",
            "learningObjectivesZh": [
                "理解預應力混凝土消除開裂、善用全截面剛度與高強預應力鋼絞線的核心原理，區分先張法（Pre-tensioning）與後張法（Post-tensioning）。",
                "掌握正常使用階段三大經典分析法：應力疊加法（P/A ± Pe/Z ± M/Z）、Magnel 設計可行域圖解與拋物線鋼束荷載平衡法（wp = 8Pe/L²）。",
                "認識預應力即時損失（彈性壓縮、摩阻、錨具回縮）與長期損失（混凝土徐變、收縮、鋼束鬆弛，合共約 20%–30%）及 HKCP Section 12 第 1/2/3 類構件應力限值。",
            ],
            "learningObjectivesEn": [
                "Distinguish pre-tensioning vs. post-tensioning (internal bonded, unbonded, external) and why prestressing overcomes RC cracking limits.",
                "Apply working-stress superposition (P/A ± Pe/Z ± M/Z), Magnel diagram inequalities, and parabolic load balancing (wp = 8Pe/L²).",
                "Quantify immediate (elastic shortening, friction, draw-in) and time-dependent losses (creep, shrinkage, relaxation; ~20–30%) and HKCP Sec. 12 Class 1–3 limits.",
            ],
            "keyClauses": [
                {"code": "CoP Concrete 2013", "clause": "Cl. 12.1–12.3", "descZh": "預應力構件分級（Class 1 無拉應力 / Class 2 無可見裂縫 / Class 3 限裂縫寬度）與正常使用容許應力", "descEn": "Prestressed member Classes 1–3 & service stress limits", "pdfUrl": SUC + "#page=195"},
                {"code": "CoP Concrete 2013", "clause": "Cl. 12.4–12.6", "descZh": "預應力即時與長期損失、張拉控制應力（≤ 0.75 fpu）與極限抗彎／抗剪", "descEn": "Prestress losses, jacking limits & ULS flexure/shear", "pdfUrl": SUC + "#page=201"},
            ],
            "diagramId": "prestressed-concept",
            "diagramCaptionZh": "圖 11.1：預應力混凝土三大分析視角 — (a) 偏心軸壓與外荷載彎矩應力疊加；(b) 拋物線預應力筋向上均布等效平衡荷載 wp = 8Pe / L²。",
            "diagramCaptionEn": "Fig. 11.1: Pre-stressed concrete mechanics — (a) elastic stress superposition (P/A ± Pe/Z ± M/Z); (b) parabolic tendon upward load balancing wp = 8Pe / L².",
            "sections": [
                {
                    "id": "ch11-s1-systems",
                    "headingZh": "11.1 先張法與後張法系統及核心優勢（PolyU Lecture 11）",
                    "headingEn": "11.1 Pre-tensioning vs. Post-tensioning Systems (PolyU Lecture 11)",
                    "paragraphsZh": [
                        "普通鋼筋混凝土在正常使用荷載下必然受拉開裂，致使受拉區混凝土成為只增自重的「無效體積」，亦因裂縫寬度限制而無法充分發揮高強鋼材（如 1860 MPa 鋼絞線）。預應力混凝土藉由預先施加軸向壓力與偏心反拱彎矩，抵消使用荷載拉應力，令全截面保持未開裂高剛度 EI，大幅拉長跨度（香港常見於 12–25 m 平台大梁、薄型後張樓板及橋梁箱形梁）。",
                        "先張法（Pre-tensioning）於預製廠先張拉鋼絞線至約 70% 極限強度，澆築養護後放鬆錨具，靠握裹力傳力，適合標準化量產；後張法（Post-tensioning）於構件預埋波紋套管，待混凝土達指定傳力強度 fci 後現場穿束張拉錨固，分為有黏結（灌漿）、無黏結及體外預應力三類。",
                    ],
                    "paragraphsEn": [
                        "Ordinary RC cracks under service tension, limiting span lengths and preventing economical use of 1860 MPa prestressing strands. Pre-stressed concrete introduces pre-compression and eccentric counter-moment to keep the full concrete section active, enabling slender long-span slabs, podium transfer girders, and segmental bridges.",
                        "Pre-tensioning stresses strands in a factory casting bed before pouring and transfers force via bond; post-tensioning threads tendons through cast-in ducts (bonded grouted, unbonded greased, or external) and jacks them once concrete attains transfer strength fci.",
                    ],
                    "callouts": [
                        {
                            "kind": "principle",
                            "titleZh": "雙工況控制：傳力階段（Transfer）vs 正常使用階段（Service）",
                            "titleEn": "Two Governing Service Stages: Transfer vs. Working Load",
                            "bodyZh": "預應力設計核心在於同時滿足兩大階段之頂底緣纖維應力包絡：(1) 傳力瞬間（僅自重 Mmin、初期預應力 Pi、較低混凝土強度 fci）防止頂緣受拉開裂與底緣壓碎；(2) 長期使用階段（最大荷載 Mmax、扣除全部損失後有效預應力 Pe = R·Pi）防止底緣超限受拉與頂緣壓碎。",
                            "bodyEn": "Every prestressed beam must satisfy extreme-fibre stress envelopes at both Transfer (minimum moment Mmin, initial force Pi, lower strength fci) and Service (maximum moment Mmax, effective force Pe = R·Pi after losses).",
                        }
                    ],
                },
                {
                    "id": "ch11-s2-magnel-balance",
                    "headingZh": "11.2 正常使用應力疊加、Magnel 圖解與荷載平衡法",
                    "headingEn": "11.2 Elastic Stress Superposition, Magnel Inequalities & Load Balancing",
                    "paragraphsZh": [
                        "採用受壓為正符號慣例，任意截面在預應力 P、偏心距 e（向下為正）與彎矩 M 作用下的頂緣應力 ft 與底緣應力 fb 可由線性彈性疊加直接得出。將傳力與使用兩階段共四條應力不等式以 1/Pi 對偏心距 e 作圖，即圍出著名的 Magnel 可行域（Feasible Zone），工程師可直觀選取最小預應力 Pi 與合理偏心距 e。",
                        "若將後張鋼束布置成跨中下垂量為 e 的拋物線線形，其對混凝土產生均勻向上的等效平衡荷載 wp = 8Pe / L²，直接抵消大部分恆載自重，極大幅度簡化連續後張樓板與大梁之撓度及彎矩設計。",
                    ],
                    "paragraphsEn": [
                        "Taking compression positive and downward eccentricity e positive, extreme-fibre stresses follow linear superposition. Plotting the four Transfer + Service stress inequalities in (e, 1/Pi) space defines the Magnel feasible region for choosing minimum prestress force Pi.",
                        "A parabolic tendon with drape e generates a uniform upward balancing load wp = 8Pe / L², directly counteracting permanent gravity loads.",
                    ],
                    "equations": [
                        {
                            "eqNo": "Eq. 11.1",
                            "labelZh": "頂緣與底緣彈性應力疊加（受壓為正）",
                            "labelEn": "Top & Bottom Fibre Stress Superposition",
                            "latex": r"f_t = \frac{P}{A} - \frac{P e}{Z_t} + \frac{M}{Z_t}, \qquad f_b = \frac{P}{A} + \frac{P e}{Z_b} - \frac{M}{Z_b}",
                            "typst": "f_t = P/A - (P e)/Z_t + M/Z_t, quad f_b = P/A + (P e)/Z_b - M/Z_b",
                        },
                        {
                            "eqNo": "Eq. 11.2",
                            "labelZh": "最小彈性截面模量（Magnel 邊界條件）",
                            "labelEn": "Minimum Elastic Section Moduli",
                            "latex": r"Z_t \ge \frac{M_{\max} - R M_{\min}}{f_{c,\mathrm{serv}} - R f_{t,\mathrm{trans}}}, \qquad Z_b \ge \frac{M_{\max} - R M_{\min}}{R f_{c,\mathrm{trans}} - f_{t,\mathrm{serv}}}",
                            "typst": "Z_t >= (M_max - R M_min)/(f_(c,\"serv\") - R f_(t,\"trans\")), quad Z_b >= (M_max - R M_min)/(R f_(c,\"trans\") - f_(t,\"serv\"))",
                        },
                        {
                            "eqNo": "Eq. 11.3",
                            "labelZh": "拋物線鋼束等效向上平衡荷載",
                            "labelEn": "Parabolic Tendon Load Balancing",
                            "latex": r"w_p = \frac{8 P_e e}{L^2}",
                            "typst": "w_p = (8 P_e e)/L^2",
                        },
                    ],
                },
                {
                    "id": "ch11-s3-losses",
                    "headingZh": "11.3 預應力損失估算（PolyU Lecture 12 & HKCP Cl. 12.4）",
                    "headingEn": "11.3 Immediate & Time-Dependent Prestress Losses (PolyU Lec 12)",
                    "paragraphsZh": [
                        "油壓千斤頂量測的張拉力 P0 會因即時與長期機制而逐步衰減，香港實務上總預應力損失通常約為初始張拉力的 20%–30%（即有效殘留係數 R = Pe / Pi ≈ 0.70–0.80）：",
                        "(1) 即時損失：先張法放張瞬間混凝土彈性壓縮（Eq. 11.4；後張法因分束順序張拉約減半至 50%）、後張套管彎折與偏差摩阻（P_x = P_0 exp(−μθ − kx)）及楔片錨具回縮滑移；(2) 長期損失：持續壓應力下混凝土徐變（Creep）、乾燥收縮（Shrinkage）與高強鋼絞線應力鬆弛（Relaxation）。",
                    ],
                    "paragraphsEn": [
                        "Jacking force P0 decays through immediate losses (elastic shortening, duct curvature/wobble friction, anchorage wedge draw-in) and time-dependent losses (concrete creep, drying shrinkage, strand relaxation), typically totalling 20%–30% of initial prestress (loss ratio R ≈ 0.70–0.80).",
                    ],
                    "equations": [
                        {
                            "eqNo": "Eq. 11.4",
                            "labelZh": "先張法彈性壓縮後殘留預應力（PolyU Lec 12 p.6）",
                            "labelEn": "Pre-tensioned Force After Elastic Shortening",
                            "latex": r"P' = \frac{P_0}{1 + \alpha_e \dfrac{A_{st}}{A}\left(1 + \dfrac{e^2 A}{I}\right)}, \qquad P_x = P_0\,e^{-(\mu\theta + k x)}",
                            "typst": "P' = P_0 / (1 + alpha_e A_(s t)/A (1 + (e^2 A)/I)), quad P_x = P_0 exp(-(mu theta + k x))",
                        }
                    ],
                    "tables": [
                        {
                            "captionZh": "表 11.1：HKCP-2013 Section 12 預應力混凝土構件正常使用分級摘要",
                            "captionEn": "Table 11.1: HKCP-2013 Section 12 Pre-stressed Concrete Serviceability Classes",
                            "headers": ["構件類別 Class", "正常使用受拉準則", "典型香港應用場景"],
                            "rows": [
                                ["Class 1（全預應力）", "嚴禁出現任何拉應力（ft ≤ 0）", "高腐蝕近海／橋梁、儲水結構、重型疲勞構件"],
                                ["Class 2（有限預應力）", "允許拉應力但低於混凝土抗拉開裂強度（無可見裂縫）", "一般屋宇後張大梁、無梁後張平板、轉換結構"],
                                ["Class 3（部分預應力）", "允許開裂但名義假設拉應力受控以滿足 0.1 / 0.2 mm 裂縫限值", "經濟型中等環境商業樓面大跨後張梁板"],
                            ],
                        }
                    ],
                    "callouts": [
                        {
                            "kind": "caution",
                            "titleZh": "開發路線聲明：本章屬教科書理論導覽",
                            "titleEn": "Roadmap Scope Notice",
                            "bodyZh": "HKStructViz 目前 v0.22.0 之 7 大互動計算工作區專注於普通鋼筋混凝土構件（Beam / Column / Slab / Wall / Staircase / Pad Footing / Pile Cap）。預應力混凝土互動計算模組（含 Magnel 圖繪製、套管摩阻損失與 Section 12 驗算）規劃於下一大版本獨立開闢。",
                            "bodyEn": "HKStructViz v0.22.0 interactive workspaces cover ordinary reinforced concrete elements. A dedicated interactive Pre-stressed Concrete solver (Magnel diagram, friction/time losses & Section 12 checks) is scheduled for a future major release.",
                        }
                    ],
                },
            ],
        },
    ]


def build_sanity_rules() -> list[dict]:
    return [
        {
            "no": "R1",
            "titleZh": "簡支梁跨中彎矩與配筋速算估計",
            "titleEn": "Simply Supported Beam Moment & Quick Steel Estimate",
            "formulaLatex": r"M = \frac{w_u L^2}{8}, \qquad A_s \approx \frac{M \text{ (kNm)}}{0.37\,d \text{ (m)}} \text{ (mm}^2\text{, T500)}",
            "formulaTypst": "M = (w_u L^2)/8, quad A_s approx (M \" (kNm)\")/(0.37 d \" (m)\") \" mm\"^2 \" (T500)\"",
            "guidanceZh": "對一般單筋 T500 梁（z ≈ 0.85d），0.87×500×0.85 ≈ 370 N/mm²，心算 M / (0.37 d) 應與求解器 As,req 相差在 ±10% 內。",
            "guidanceEn": "For typical singly-reinforced T500 beams (z ≈ 0.85d), M(kNm)/(0.37·d(m)) gives an instant ±10% sanity check on As,req.",
        },
        {
            "no": "R2",
            "titleZh": "梁與板跨厚比經驗界線（L/d）",
            "titleEn": "Span-to-Effective-Depth Ratio Rule of Thumb",
            "formulaLatex": r"\text{簡支梁 } L/d \approx 12\text{–}16, \quad \text{連續梁 } 16\text{–}22, \quad \text{雙向板 } 24\text{–}32, \quad \text{懸臂 } 6\text{–}8",
            "formulaTypst": "\"簡支梁 \" L/d approx 12\"–\"16, quad \"連續梁 \" 16\"–\"22, quad \"雙向板 \" 24\"–\"32, quad \"懸臂 \" 6\"–\"8",
            "guidanceZh": "若輸入截面跨厚比遠離常規區間，撓度或抗剪往往會先於抗彎成為主控限制。",
            "guidanceEn": "Sections outside typical span/depth ratios are usually governed by deflection or shear rather than flexure.",
        },
        {
            "no": "R3",
            "titleZh": "柱短柱軸壓上限與軸壓比紅線",
            "titleEn": "Column Axial Capacity & Ductility Ratio Limit",
            "formulaLatex": r"N_{uz} = 0.45 f_{cu} A_c + 0.87 f_y A_{sc}, \qquad N_{cr} = \frac{N}{0.45 f_{cu} A_c} \le 0.75",
            "formulaTypst": "N_(u z) = 0.45 f_(c u) A_c + 0.87 f_y A_(s c), quad N_(c r) = N/(0.45 f_(c u) A_c) <= 0.75",
            "guidanceZh": "香港實務上柱設計軸壓比若超過 0.65 須留意延性箍筋加密；超過 0.75 則違反 Cl. 9.9.2 延性上限。",
            "guidanceEn": "Keep axial load ratio Ncr well below 0.75 (Cl. 9.9.2); ratios above 0.65 demand dense confinement detailing.",
        },
        {
            "no": "R4",
            "titleZh": "抗剪壓潰天花板（香港 7.0 MPa）",
            "titleEn": "HK Shear Crushing Ceiling (7.0 MPa)",
            "formulaLatex": r"v = \frac{V}{b_v d} \le \min\!\left(0.8\sqrt{f_{cu}},\; 7.0\text{ MPa}\right)",
            "formulaTypst": "v = V/(b_v d) <= min(0.8 sqrt(f_(c u)), 7.0 \" MPa\")",
            "guidanceZh": "無論加多密箍筋均無法拯救腹板混凝土斜壓壓潰；一旦 v 逼近上限必須加大截面寬度 bw 或深度 h。",
            "guidanceEn": "Additional shear links cannot prevent diagonal web crushing—increase bw or h whenever v approaches the ceiling.",
        },
        {
            "no": "R5",
            "titleZh": "獨立基礎 SLS 面積初估與雙向偏心核",
            "titleEn": "Pad Footing SLS Area & Middle-Third Kern Rule",
            "formulaLatex": r"A_{\mathrm{req}} \approx \frac{1.1 N_{\mathrm{SLS}}}{q_a}, \qquad \frac{6 e_x}{L_x} + \frac{6 e_y}{L_y} \le 1 \;\text{（全基底受壓無脫空）}",
            "formulaTypst": "A_(\"req\") approx (1.1 N_(\"SLS\"))/q_a, quad (6 e_x)/L_x + (6 e_y)/L_y <= 1",
            "guidanceZh": "預留約 10% 計入承台及覆土自重；當偏心超出核心區時必須採用無拉應力開裂重分布檢核最大角壓。",
            "guidanceEn": "Allow ~10% extra area for footing/backfill weight; eccentricities outside the kern require no-tension contact redistribution.",
        },
        {
            "no": "R6",
            "titleZh": "樁承台桁架反力平衡與 3φ 樁距門檻",
            "titleEn": "Pile Cap Equilibrium & 3φ Spacing Gate",
            "formulaLatex": r"\sum P_i = N_{\mathrm{tot}}, \qquad \text{若 } L/\phi > 3 \Rightarrow \text{須核 } 1.5d \text{ 柱周沖切與 } 1.5\phi \text{ 集中底筋}",
            "formulaTypst": "sum P_i = N_(\"tot\"), quad L/phi > 3 => \"須核 1.5d 沖切與 1.5\" phi \" 集中底筋\"",
            "guidanceZh": "任何單樁反力為負（受拉拔）必須由 RSE 另作抗拔樁及頂筋設計，不可直接沿用純受壓承台簡化模型。",
            "guidanceEn": "Any tension/uplift pile reaction invalidates a compression-only cap model and triggers Fail-Closed BLOCKED.",
        },
    ]


def main() -> None:
    data = {
        "meta": {
            "bookTitleZh": "香港鋼筋混凝土結構設計教科書暨 HKStructViz 工程手冊",
            "bookTitleEn": "Hong Kong Reinforced Concrete Structural Design Textbook & HKStructViz Engineering Manual",
            "subtitleZh": "依香港屋宇署《混凝土結構作業守則 2013（2020 版含 2022–2024 修訂）》、《基礎作業守則 2017（2024 版含 2025 修訂）》及全 39 份官方規範編撰",
            "subtitleEn": "Aligned with HK Buildings Department CoP Concrete 2013 (2020 Ed.), CoP Foundations 2017 (2024 Ed.), CoP DIL 2011, CoP Wind 2019 & All 39 Official BD Publications",
            "editionNoteZh": "單一數據源雙軌出版：線上互動紙本閱讀器（預設淺色護眼紙本模式，一鍵載入工作區）與離線 Typst 向量排版 PDF 完全同步。",
            "editionNoteEn": "Single-source dual-output edition: Online Interactive Paper-Light Textbook Reader and compiled vector Typst PDF stay 100% synchronized on every release.",
            "academicSources": [
                "Hong Kong Buildings Department — Code of Practice for Structural Use of Concrete 2013 (2020 Edition + Feb 2022 / Jun 2023 / Apr 2024 Amendments)",
                "Hong Kong Buildings Department — Code of Practice for Foundations 2017 (2024 Edition + Sep 2025 Amendments), CoP DIL 2011 (2021 Ed.), CoP Wind Effects 2019 (+ Dec 2023)",
                "The Hong Kong Polytechnic University (PolyU) — CSE30310 Design of Concrete Structures (Lectures 1–12 & Standard Reinforcement Tables)",
                "Hong Kong Institute of Vocational Education (IVE) — CON4339 Structural Design Notes (CH1–CH7) & HKHA Manual for Design and Detailing of RC (2013)",
                "Civil Engineering and Development Department (CEDD GEO) — Geoguides 1–7",
            ],
        },
        "chapters": build_chapters(),
        "continuousTBeamCaseStudy": build_continuous_tbeam_case_study(),
        "bdCodesCatalogue": build_bd_codes_catalogue(),
        "ceddGeoguides": build_cedd_geoguides(),
        "rebarTables": build_rebar_tables(),
        "sanityRules": build_sanity_rules(),
    }
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"[build_textbook_data] Wrote {OUT_PATH} ({OUT_PATH.stat().st_size / 1024:.1f} KB, {len(data['chapters'])} chapters, {len(data['bdCodesCatalogue'])} BD codes).")


if __name__ == "__main__":
    main()
