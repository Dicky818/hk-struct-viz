# v0.15.1 手機工程結果可見性 / Mobile result visibility

手機結果可到達，但首屏與第一次捲動都看不到工程結果。中央 KPI 排在長參數頁之後；3D 延遲載入運作正常，但沒有縮短看結果的操作距離。若產品定位包含手機現場快速覆核，建議改善結果入口後再聲稱「手機快速覆核」；本次沒有修改產品。

Results are reachable, but neither the initial viewport nor the first scroll shows an engineering result. The central KPI strip follows a long input pane. Lazy 3D works, but does not reduce navigation distance. If quick site-side mobile review is a product goal, improve result access before making that claim. This is a UX audit, not independent calculation certification.

## 固定版本及測試方法 / Build and method

Fresh tests ran against [public v0.15.1](https://dicky818.github.io/hk-struct-viz/) on 9 December 2026. The actual Chromium PDFs identify v0.15.1 / `7377333`. Read-only local source inspection used `/home/ubuntu/hk-struct-viz`, SHA `7377333ac3e3ece53b9acd77e1cb4e498b469531`. The local checkout's final Git status is clean. Linux Playwright launched its own `/usr/bin/chromium` and installed WebKit; no Manus-browser Chromium was used. Browser versions are recorded per run in the raw JSON.

核心矩陣為兩個轉換構件、兩個寬度、兩個引擎，共 8 個場景。390×844 做完整拖拉、3D 及列印；360×800 做可見性及頁寬驗證。舊 `touch.txt` / `webkit.txt` 只作背景，以下數字是本次新測試。

The core matrix is 2 elements × 2 viewports × 2 engines = 8 scenarios. The selected presets are **香港平台深轉換梁 / HK Podium Transfer Beam**, initially h=2600 mm, and **香港高層平台轉換板 / Transfer Plate**, initially h=2200 mm. After the preset touch tap, the audit resets the document to the top and captures the settled viewport. Geometry measurements are CSS pixels, not physical device pixels.

「工程值」指計算出的荷載、配筋需求／實配、承載需求或判定；不計算輸入值、預設說明或 3D 載入文字。梁最早的判定是側欄的配筋 PASS，數值是 As,req / As,min；板最早的計算值是側欄 n_ULS。板的 TP PASS 與中央需求 KPI 另外量度，避免把荷載值當成構件已通過。

A result is visible only where its rendered bounds intersect the viewport **below the sticky header**. DOM attachment alone is not visibility. Screenshots corroborate the bounds. In the timed runs, the entire numerical row, including its label, must fit below the header and above the viewport bottom.

**Input-method boundary:** Chromium's first swipe, continuous slider drags and orbit gestures use CDP browser touch input. Both engines use real Playwright touchscreen taps for tabs/presets/workings. Linux mobile WebKit does not support Playwright `mouse.wheel`; its scroll-distance runs use explicitly **simulated `scrollBy`/`scrollTo`**, and its continuous slider/orbit tests use genuine browser **mouse input**, not touch drag. Chromium's later distance steps use wheel input. These are Linux engines, not physical iPhone Safari.

## 首個可見結果與操作距離 / First result and travel

首屏：8/8 有 DOM 結果，0/8 有可見數值結果。第一次捲動後亦是 0/8。Chromium 第一個真觸控 swipe 實際移動 405–509 px；WebKit 模擬步進固定為 420 px。

All eight scenarios have attached result DOM, but **0/8 show a numerical result initially**, and **0/8 show the earliest result after the first scroll**. The sticky header occupies 260.5 px at 390×844, or 30.86% of the viewport; at 360×800 it occupies 292.5 px, or 36.56%.

| Engine | Element | Viewport | First numerical card y | KPI y | Transfer banner y | First scroll Δy | Observed numerical-result scrollY |
|---|---|---:|---:|---:|---:|---:|---:|
| Chromium | Beam | 390×844 | 2096.50 | 3355.75 | 3621.25 | 509 | 1349 |
| Chromium | Slab | 390×844 | 1891.81 | 2153.14 | 2307.14 | 405 | 1245 |
| Chromium | Beam | 360×800 | 2228.00 | 3487.25 | 3800.25 | 467 | 1727 |
| Chromium | Slab | 360×800 | 1957.56 | 2218.89 | 2392.89 | 446 | 1286 |
| WebKit | Beam | 390×844 | 2148.50 | 3434.75 | 3700.25 | 420 simulated | 1680 |
| WebKit | Slab | 390×844 | 1915.81 | 2177.14 | 2331.14 | 420 simulated | 1260 |
| WebKit | Beam | 360×800 | 2280.00 | 3566.25 | 3879.25 | 420 simulated | 1680 |
| WebKit | Slab | 360×800 | 1981.56 | 2242.89 | 2416.89 | 420 simulated | 1260 |

`y` is the target's document coordinate at the original preset, before editing. The beam numerical-card boundary is not the number's baseline. A separate fresh 390 px probe measured the exact labelled numerical row at y=2105.50 (Chromium) / 2157.50 (WebKit). Its earlier **local reinforcement** PASS badge is at y=1891 / 1943. Slab n_ULS is at y=1891.81 / 1915.81 and reads 90.46 kPa. These displayed values are observations, not independently approved engineering answers.

The last column is a sampled scroll position where the numerical value became readable. It is not a theoretical minimum or a human swipe-count estimate. At 390 px, aligning the complete KPI strip 8 px below the sticky header requires scrollY=3087.25 for Beam and 1884.64 for Slab in Chromium. WebKit's corresponding distances are 3166.25 and 1908.64 px. These alignment distances are calculated from measured y and header height.

### 人工節奏計時 / Artificially paced elapsed time

另做 390×844 Chromium 每構件 3 次重複。開始點是**觸控點選預設之前**，應用程式已載入；不是由首次開啟網站開始。預設後返回頂部，等待 500 ms，然後每步 `scrollBy(0,420)` 加 250 ms 等待，直到完整數值行可見。

| Chromium 390×844 | Repeats | Median numerical DOM attached | Median complete numerical row visible |
|---|---:|---:|---:|
| Transfer Beam | 3 | 660.07 ms | 2497.27 ms |
| Transfer Plate | 3 | 591.18 ms | 2113.09 ms |

These are **artificially paced automation timings**, including browser/locator overhead and the prescribed waits. They are not human completion times, cold-load performance, or a speed budget. The six end screenshots and full measured bounds are in [timed raw evidence](final-timed-visibility.json). All six finish with the complete labelled numerical row within the unobscured viewport.

## 真正導航路徑及 UX 缺陷 / Navigation and UX findings

**M-01 — 長輸入先於結果 / Inputs precede results.** 梁的實際路徑是「預設 → 截面及跨度 → 材料 → 配筋側欄結果 → 荷載及多工況 → 中央 KPI → Workings → 公式卡」。板是「頁首 Slab → 預設 → 幾何及轉換參數 → 材料／鋼筋 → n_ULS → KPI → TP 判定 → 圖及公式」。兩者在頂部都沒有可見的 Results 快捷跳轉；梁 Workings 本身亦要先捲到 KPI 下方。板主工作區沒有同類 `nav`。若手機快速看結果是目標，這是中等優先 UX 問題。

The Beam Workings navigation starts at y=3519.75 (Chromium 390) / 3598.75 (WebKit 390). It cannot help the initial top-of-page user reach the first result. The large sticky header remains throughout scrolling. A compact sticky **Inputs / Results / Workings** control, preserving share-state hashes, would address the travel without forcing early 3D loading.

**M-02 — Workings 標題被頁首遮擋 / Jump target heading is occluded.** 兩個引擎實際 touch tap「有效深度」後，卡片頂部落在 viewport y≈0，而 sticky header 底為260.5。卡片獲焦點及內容可讀，但標題／狀態在頁首後方。2/2 重現。建議跳轉計入頁首高度，或設置 `scroll-margin-top`，並驗證焦點卡片標題及判定都完整可見。

**M-03 — 觸控目標偏矮 / Short touch targets.** 樓板頁籤實測高度為26 px；梁 Workings 各按鈕為26.5 px，未達本項 UX 檢查採用的44 px目標。樓板頁籤中央 hit-test 在兩個引擎都命中該 BUTTON，真 touch tap 後成功掛載 Slab 工作區（2/2）。**沒有中央命中被遮擋的證據**；目標偏小與目標受遮擋是不同問題。

Initial harness failures were selector/API issues, not product navigation failures: `HK.*Transfer Plate` matched zero buttons in the Chinese UI; the Chinese preset name matched one. Mobile WebKit wheel is unsupported. First-attempt JSON/logs remain in `attempts/`; use the distinct `final-*` JSONs for conclusions. The final run completes 8/8 without a fatal harness error.

## 觸控、3D 及真正列印 / Gestures, lazy 3D and printing

| Check | Result / denominator | Truthful boundary |
|---|---:|---|
| Core mobile scenarios completed | 8/8 | Two widths, two engines, two transfer elements |
| No horizontal document overflow | 8/8 | scrollWidth equals viewport width at top |
| Initial 3D unactivated, no canvas | 8/8 | Offscreen slot remains deferred |
| Full network probe: no vendor-three, vendor-r3f or Viewport3D request at top | 4/4 | Fresh 390 px contexts; full URLs retained |
| Chromium continuous true-touch slider drag | 2/2 | Beam 2600→3100 mm, 15 distinct values; Slab 2200→2750 mm, 9 values |
| WebKit continuous mouse slider drag | 2/2 | Beam 2600→3125 mm, 19 values; Slab 2200→2750 mm, 11 values; **not touch drag** |
| Result banner updates while 3D still unopened | 4/4 | Slider input events are trusted browser events |
| 3D activates when reached | 4/4 | Real canvas appears; viewport module requested |
| Chromium true-touch orbit changes model image without page scroll | 2/2 | before/after screenshots; scrollDelta=0 |
| WebKit mouse orbit changes model image without page scroll | 2/2 | Mouse gesture only; scrollDelta=0 |
| Actual Chromium PDF: version, edited h and workings present | 2/2 | Generated from screen before activating 3D |
| Linux WebKit native PDF API | Unsupported, 2 attempts | Playwright explicitly supports PDF only in headless Chromium |
| Linux WebKit `window.print()` observed native events | 0/2 | No output or native print lifecycle verified |
| WebKit simulated beforeprint/afterprint mounting | 2/2 | 14 Beam / 6 Slab step rows mounted; removed afterward |
| Runtime `pageerror` events | 0 across 8 | No claim of full console/network-error audit |
| Physical iPhone Safari checks executed | 0/6 planned | No physical device accessible |

拖拉後的兩份真正 Chromium PDF 分別是梁 h=3100 mm（14頁）及板 h=2750 mm（3頁）。各次 PDF 觸發的 beforeprint / afterprint 都是 `isTrusted=true`，3D 在 PDF 前後均未啟用。首頁已作影像檢查；本次沒有逐頁簽核全部分頁或独立重算紙本值。

The generated PDFs are [Beam actual PDF](final-chromium-beam-390.pdf) and [Transfer Plate actual PDF](final-chromium-slab-390.pdf). Chromium PDF success is distinct from **iOS Print / AirPrint**, which has not been verified. The WebKit synthetic event test establishes hook mounting/removal only; it is not a native print pass.

## 畫面證據 / Screens

The image set preserves viewport shots rather than only full-page DOM screenshots. The KPI/orbit shots are **after the geometry drag**, so their values intentionally differ from the original-preset table above.

![390 px top: input-first screen / 首屏未見工程結果](final-chromium-beam-390-top.png)

![390 px first touch scroll: still input controls / 第一次觸控捲動仍是輸入](final-chromium-beam-390-first-scroll.png)

![First actual reinforcement value is readable / 首個實際配筋值可讀](final-chromium-beam-390-first-value.png)

![Transfer plate KPI and TP status after drag / 拖拉後轉換板 KPI 及狀態](final-chromium-slab-390-kpi.png)

![Workings jump: heading behind sticky header / Workings 標題被頁首遮擋](final-chromium-beam-390-workings.png)

WebKit equivalents, orbit before/after, touch-tab before/after and actual PDF first-page renders are retained as `final-*.png` in the same folder.

## 真實 iPhone Safari 驗收表 / Physical iPhone Safari checklist

每項現時狀態均為 **NOT RUN — no physical device accessible / 未執行，沒有可用真機**。執行者記錄 iPhone 型號、iOS/Safari 版本、直向可用 viewport、文字縮放及日期。用 Safari 私密分頁打開固定 URL，確認 v0.15.1；不要以 Linux WebKit 結果填入真機 PASS。

Use statuses **PASS—physical**, **FAIL—physical**, **BLOCKED—with reason**, or **NOT RUN**. `SIMULATED` and `LINUX ENGINE VERIFIED` may describe separate lab evidence, never physical completion. Screen recording is optional; if recorded, capture the top-of-page start, uninterrupted gesture, result and print preview. Avoid recording personal notification content.

1. **Entry and first visible value / 首個結果。** Tap Beam's transfer preset, return to the top, capture the first screen. Swipe upward once outside controls, from roughly 80% to 30% of the available viewport height. Record whether a complete labelled result is visible, then count further swipes until it is. Repeat for Slab and its Chinese transfer preset. Acceptance for the proposed *quick-review UX*: a visible Results action reaches a complete KPI/status within one tap, or a complete result appears within the first swipe. This is a proposed usability target; the frozen lab build currently misses it.
2. **Touch target and headings / 觸控及標題。** Tap the centre of Slab, verify the Slab preset appears. Reach Beam Workings and tap Effective depth. Acceptance: 5/5 centre taps activate the intended control; the target heading and its status are fully below the sticky header. Record misses and any hidden heading rather than calling a small target obstructed.
3. **Continuous geometry edit / 連續拖拉。** With 3D still offscreen, drag Beam h from2600 toward3000 mm over about2 seconds; repeat Slab from2200 toward2600. Acceptance: at least3 distinct intermediate displayed input values during the uninterrupted drag; the end value persists after finger release; the related banner/workings show the edited h. Record the actual end value rather than expecting the lab's exact endpoint.
4. **Lazy 3D and native touch orbit / 延遲3D及真觸控旋轉。** Return to top; confirm no blank 3D blocks cover the input controls. Scroll to the viewport, wait for a visible model, then drag one finger horizontally about60 CSS px on the model. Acceptance: model orientation visibly changes and page position does not shift; controls remain usable. With optional Safari Web Inspector, confirm vendor-three/r3f and viewport modules are requested only when the 3D area is reached. Without network instrumentation, mark the network subcheck NOT RUN, not PASS.
5. **iOS print preview / 原生列印預覽。** Before first visiting3D, edit h, tap app Print BD; also test Safari Share→Print. Acceptance: native preview opens; v0.15.1, the exact edited h and numerical workings are visible; no stale previous h is printed. Save the preview to Files if supported and inspect every page for missing rows, clipped columns or blank-page insertion. This remains distinct from Chromium PDF generation.
6. **AirPrint and return / AirPrint及返回。** If an approved AirPrint printer is available, select it and print the edited sheet; otherwise mark the printer subcheck BLOCKED—no printer. Acceptance: printed h/version match preview; cancelling or returning to Safari preserves edited inputs and permits another edit/orbit. Optional screen capture shows preview entry and return. No AirPrint result is claimed in this audit.

## 條件式產品建議及重跑 / Conditional recommendation and reproduction

若用途只是桌面設計、手機偶爾閱讀，保留「手機可讀、需捲動」的描述即可；本項沒有提出計算功能停用。若手機是主要使用情境，優先處理 M-01（頂部結果入口／收窄 sticky header），再處理 M-02（跳轉偏移）及 M-03（44 px觸控區）。保留現有離屏3D延遲載入。任何修改都要重新量度首個可見工程值，並做分享 hash、輸入→結果→紙本一致性回歸。

If physical iPhone Safari and AirPrint are advertised as verified, obtain the six physical checks before that sign-off. Native print support is currently **unverified**, not failed on iPhone. This UX recommendation is separate from the parent engineering audit's release decision.

Re-run from this folder with Python Playwright, installed Linux WebKit, `/usr/bin/chromium` and Poppler:

```bash
python3 final_run.py > final-run.log 2>&1
python3 network_probe.py > final-network.log 2>&1
python3 final_pack.py > final-pack.log
python3 timed_visibility.py > final-timed.log 2>&1
```

The scripts are [core audit](mobile_audit.py), [final-run entry](final_run.py), [network/precise-row probe](network_probe.py), [paced timing](timed_visibility.py), and [pack/statistics](final_pack.py). The authoritative raw files are [final core JSON](final-raw.json), [hit tests](final-hit-tests.json), [full top network and precise rows](final-network-rows.json), [timing runs](final-timed-visibility.json) and [counts](final-counts.json).

Source inspection used `BeamWorkspace.tsx`, `SlabWorkspace.tsx`, `ParamSidebar.tsx`, `SlabParamSidebar.tsx`, `NumericParamField.tsx` and `DeferredViewport.tsx`. Relevant layout, visual-review, structural-audit and 3D QA skills were read. No build, solver, Git commit or product-file edit was performed. A write-scope mistake briefly created a local `attempts` directory containing copied config files; it was removed immediately. Final product Git status is clean; final audit artifacts are under the requested mobile directory.
