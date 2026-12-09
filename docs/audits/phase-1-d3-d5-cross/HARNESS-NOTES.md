# C1 取證修訂紀錄

第二輪預先記錄：2026-12-09 08:17 UTC。C1 與 D3 expected／fixtures 完全不變。第一輪 `c1-run-01` 全部原始 PDF、DOM、結果及 hash 保留。

第一輪把 KaTeX `innerText` 的字形分行誤當作缺少原生數值。第二輪於同一 `data-print-step` 再讀 `textContent`，其中含原生 MathML annotation；PDF 仍須在該 row 標題至下一 row 標題之間包含數值。不能借用別的 row。

TP04 native row 使用 `[NOT_ASSESSED]`，screen 顯示 `NOT ASSESSED`。第二輪各自核對原生格式，並在 bounded scope 核對上下區 `[NOT_ASSESSED]`。同一 bounded row 禁止 `[PASS]`。

PF1 原始 qMax 為 176.92499999999998 kPa。畫面顯示 176.93。第一輪硬寫 176.92，錯用了 Python 取整而不是檢查顯示精度。第二輪在指定 SLS row 用 `q_max(gross)=數值 kPa` 解析，按兩位小數的 ±0.005000001 kPa 顯示容差核對封存 expected。這個容差不影響 PASS／FAIL 或 BLOCKED。

PF1 native block code 是 `MISSING_SOIL_PROVENANCE`；第二輪核對該實際 code 及 null qa。分項 matrix PDF 標籤有視覺省略號，第二輪按八個順序相同的分項狀態逐一核對，必須 bounded matrix 內正好六 BLOCKED、兩 NOT_ASSESSED、零 PASS。PDF header 必須同時 qa=MISSING 及指定 fail-closed alert。省略標籤另列印刷可讀性備註，不把全文 BLOCKED 當 enforcement。

第三輪預先記錄：2026-12-09 08:19 UTC。第二輪 `c1-run-02` 同樣全部保留。發現 native `beforeprint` 觸發 React 非同步加入 working groups，`page.pdf()` 前組件完成，但 DOM 提前讀取時未完成。第三輪在 dispatch 後先等 350 ms，再讀同一 row；PDF 不變、值不變。PF1 bounded matrix 的 whitespace normalization 令 PASS 後緊接下一行 ULS，第二輪誤設英文 word boundary，漏計五個狀態。第三輪在同一有界 matrix 按固定列序解析八個狀態，禁止遺失或多出分項。

第五輪前修訂：2026-12-09 08:22 UTC。`c1-run-03` 因 4297 bind 暫時 Address already in use，未執行 build/browser；現場 `ss -ltnp` 已確認無監聽程序。第四輪已完成九份 PDF，PF1 三條鏈全部通過。

第四輪六個 transfer PDF FAIL 的真正原因是 DOM 邊界：原生 `workingGroups` 渲染成 `data-print-working` 相鄰 tr，不是 `data-print-step` 主 tr 的子節點。PDF 有界片段已包含所有要求數值。第五輪把同一 `data-print-step` 主 tr 連同其後的 working tr 收集，嚴格止於下一個 `data-print-step`，與 PDF 原有「此 step 標題至下一 step 標題」邊界一致。保留每一個 tr 的 `step`、`working`、`innerText`、`textContent`。這是取證修正，工程判定、expected、fixtures、產品 source 及分母不變。先前非同步更新推測在此更正：產品 `usePrintSheet` 使用 flushSync；缺值原因是相鄰 tr 沒有被第一輪至第四輪 DOM 選擇器收集。

第六輪：2026-12-09 08:23–08:24 UTC。第五輪僅端口 bind 預檢故障，沒有 browser 執行；第六輪為預檢 socket 設 SO_REUSEADDR，避免已停止 preview 的 TCP TIME_WAIT 被誤判佔用。Vite 仍 strictPort、owned PID、served fingerprint 三重確認，沒有借用其他 preview。最終 27/27 PASS；所有先前輪保留。
