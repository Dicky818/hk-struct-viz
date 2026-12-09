import json, subprocess, time, urllib.request
from playwright.sync_api import sync_playwright

FIXTURES = {
    "TB-ENV-AB": "/home/ubuntu/transfer-audit151/envelope/TB-ENV-AB.hkstruct.json",
    "TP-M800": "/home/ubuntu/transfer-audit151/small-moment/TP-M800.hkstruct.json",
    "TP04-corner": "/home/ubuntu/transfer-audit151/plate/TP04-corner.hkstruct.json",
    "TP08-opening": "/home/ubuntu/transfer-audit151/plate/TP08-opening.hkstruct.json",
}

proc = subprocess.Popen(
    ["npx", "vite", "preview", "--host", "127.0.0.1", "--port", "4181", "--strictPort"],
    cwd="/home/ubuntu/hk-struct-viz",
    stdout=subprocess.DEVNULL,
    stderr=subprocess.DEVNULL,
)
BASE_URL = "http://127.0.0.1:4181/hk-struct-viz/"
for _ in range(40):
    try:
        urllib.request.urlopen(BASE_URL, timeout=1)
        break
    except Exception:
        time.sleep(0.25)

results = {"errors": [], "checks": []}
def assert_ok(name, cond, detail=""):
    status = "PASS" if cond else "FAIL"
    results["checks"].append({"name": name, "status": status, "detail": detail})
    print(f"[{status}] {name}: {detail}")
    if not cond:
        results["errors"].append(f"{name}: {detail}")

try:
    with sync_playwright() as p:
        # 1. Desktop Chromium (1440x900)
        browser = p.chromium.launch(executable_path="/usr/bin/chromium", headless=True, args=["--no-sandbox"])
        ctx = browser.new_context(viewport={"width": 1440, "height": 900})
        page = ctx.new_page()
        console_errs = []
        page.on("pageerror", lambda e: console_errs.append(str(e)))
        page.on("console", lambda m: console_errs.append(m.text) if m.type == "error" else None)

        page.goto(BASE_URL, wait_until="networkidle")
        page.wait_for_selector('[data-testid="beam-workspace"]')
        assert_ok("Version badge displays v0.16.0", "v0.16.0" in page.locator('[data-testid="app-sticky-header"]').inner_text(), "v0.16.0 in header")
        page.locator("button", has_text="轉換梁").first.click()
        page.wait_for_selector('[data-testid="transfer-beam-verdict-badge"]')
        tb_badge = page.locator('[data-testid="transfer-beam-verdict-badge"]').inner_text()
        assert_ok("P0 Desktop Transfer Beam preset honest verdict", "NOT ASSESSED" in tb_badge and "GLOBAL NOT ASSESSED" in tb_badge, tb_badge)

        pdf_tb = "/tmp/v016_tb_preset.pdf"
        page.pdf(path=pdf_tb, format="A4", print_background=True)
        txt_tb = subprocess.check_output(["pdftotext", pdf_tb, "-"], text=True)
        assert_ok("P0 A4 PDF Transfer Beam preset has single-line Status: NOT ASSESSED & v0.16.0",
                  "Status: NOT ASSESSED" in txt_tb and "Global Verdict: [NOT ASSESSED]" in txt_tb and "v0.16.0" in txt_tb,
                  "Status: NOT ASSESSED + v0.16.0 in PDF")

        page.locator('input[type="file"]').set_input_files(FIXTURES["TB-ENV-AB"])
        page.wait_for_timeout(400)
        tb_env_badge = page.locator('[data-testid="transfer-beam-verdict-badge"]').inner_text()
        assert_ok("P0+P1 Import TB-ENV-AB -> FAIL on screen", "FAIL" in tb_env_badge, tb_env_badge)
        pdf_env = "/tmp/v016_tb_env_ab.pdf"
        page.pdf(path=pdf_env, format="A4", print_background=True)
        txt_env = subprocess.check_output(["pdftotext", pdf_env, "-"], text=True)
        assert_ok("P0+P1 Import TB-ENV-AB -> FAIL in A4 PDF + LC-B",
                  "Status: FAIL" in txt_env and "LC-B" in txt_env,
                  "Status: FAIL + LC-B in PDF")

        page.locator("nav button", has_text="Slab").first.click()
        page.wait_for_selector('[data-testid="slab-workspace"]')
        page.locator("button", has_text="轉換板").first.click()
        page.wait_for_selector('[data-testid="transfer-slab-verdict-badge"]')
        tp_badge = page.locator('[data-testid="transfer-slab-verdict-badge"]').inner_text()
        assert_ok("P0 Desktop Transfer Plate preset honest verdict", "NOT ASSESSED" in tp_badge, tp_badge)
        pdf_tp = "/tmp/v016_tp_preset.pdf"
        page.pdf(path=pdf_tp, format="A4", print_background=True)
        txt_tp = subprocess.check_output(["pdftotext", pdf_tp, "-"], text=True)
        assert_ok("P0 A4 PDF Transfer Plate preset has single-line Status: NOT ASSESSED & v0.16.0",
                  "Status: NOT ASSESSED" in txt_tp and "v0.16.0" in txt_tp,
                  "Status: NOT ASSESSED + v0.16.0 in PDF")

        page.locator('input[type="file"]').set_input_files(FIXTURES["TP-M800"])
        page.wait_for_timeout(400)
        tp_m800_badge = page.locator('[data-testid="transfer-slab-verdict-badge"]').inner_text()
        assert_ok("P0+P1 Import TP-M800 -> FAIL on screen", "FAIL" in tp_m800_badge, tp_m800_badge)
        pdf_m800 = "/tmp/v016_tp_m800.pdf"
        page.pdf(path=pdf_m800, format="A4", print_background=True)
        txt_m800 = subprocess.check_output(["pdftotext", pdf_m800, "-"], text=True)
        assert_ok("P0+P1 Import TP-M800 -> FAIL in A4 PDF with Mt=800",
                  "Status: FAIL" in txt_m800 and "Mt=800.0 kNm" in txt_m800,
                  "Status: FAIL + Mt=800.0 kNm in PDF")

        page.locator('input[type="file"]').set_input_files(FIXTURES["TP04-corner"])
        page.wait_for_timeout(400)
        tp04_badge = page.locator('[data-testid="transfer-slab-verdict-badge"]').inner_text()
        assert_ok("P1 Import TP04-corner -> NOT ASSESSED (never PASS)", "NOT ASSESSED" in tp04_badge and "LOCAL NOT_ASSESSED" in tp04_badge, tp04_badge)

        page.locator('input[type="file"]').set_input_files(FIXTURES["TP08-opening"])
        page.wait_for_timeout(400)
        tp08_banner = page.locator('[data-testid="transfer-slab-banner"]').inner_text()
        assert_ok("P1 Import TP08-opening -> shows Fig. 6.14 deduction 1651.3 mm", "1651.3 mm" in tp08_banner, "1651.3 mm")

        assert_ok("Desktop Chromium zero console/page errors", len(console_errs) == 0, str(console_errs))
        ctx.close()
        browser.close()

        # 2. Mobile Checks across Chromium AND Linux WebKit at 390x844 and 360x800
        for engine_name, launcher in [
            ("chromium", lambda: p.chromium.launch(executable_path="/usr/bin/chromium", headless=True, args=["--no-sandbox"])),
            ("webkit", lambda: p.webkit.launch(headless=True)),
        ]:
            browser = launcher()
            for vw, vh in [(390, 844), (360, 800)]:
                ctx = browser.new_context(viewport={"width": vw, "height": vh}, has_touch=True, is_mobile=(engine_name == "chromium"))
                page = ctx.new_page()
                errs = []
                page.on("pageerror", lambda e: errs.append(str(e)))
                page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)

                page.goto(BASE_URL, wait_until="networkidle")
                page.wait_for_selector('[data-testid="beam-workspace"]')
                page.locator('input[type="file"]').set_input_files(FIXTURES["TB-ENV-AB"])
                page.wait_for_selector('[data-testid="beam-mobile-summary"]')
                page.evaluate("window.scrollTo(0, 0)")
                page.wait_for_timeout(200)

                metrics = page.evaluate("""() => {
                  const header = document.querySelector('[data-testid="app-sticky-header"]');
                  const summary = document.querySelector('[data-testid="beam-mobile-summary"]');
                  const verdict = document.querySelector('[data-testid="beam-mobile-verdict"]');
                  const hr = header.getBoundingClientRect();
                  const sr = summary.getBoundingClientRect();
                  const navBtns = Array.from(header.querySelectorAll('button, a')).map(el => el.getBoundingClientRect().height);
                  const sumBtns = Array.from(summary.querySelectorAll('button')).map(el => el.getBoundingClientRect().height);
                  return {
                    headerH: hr.height,
                    summaryTop: sr.top,
                    summaryBottom: sr.bottom,
                    verdictText: verdict.textContent.trim(),
                    canvasCount: document.querySelectorAll('canvas').length,
                    overflow: document.documentElement.scrollWidth - window.innerWidth,
                    minHeaderBtnH: Math.min(...navBtns),
                    minSumBtnH: Math.min(...sumBtns),
                  };
                }""")
                assert_ok(f"P2 {engine_name} {vw}x{vh} Beam slim header (<=120px)", metrics["headerH"] <= 120, f"headerH={metrics['headerH']:.1f}px")
                assert_ok(f"P2 {engine_name} {vw}x{vh} Beam first-screen results visible without 3D",
                          metrics["summaryTop"] >= metrics["headerH"] - 1 and metrics["summaryBottom"] <= vh and metrics["canvasCount"] == 0 and "FAIL" in metrics["verdictText"],
                          f"top={metrics['summaryTop']:.1f}, bot={metrics['summaryBottom']:.1f}, canvas={metrics['canvasCount']}")
                assert_ok(f"P2 {engine_name} {vw}x{vh} Beam zero horizontal overflow", metrics["overflow"] <= 1, f"overflow={metrics['overflow']}px")
                assert_ok(f"P2 {engine_name} {vw}x{vh} Beam tap targets >= 44px", metrics["minHeaderBtnH"] >= 43.5 and metrics["minSumBtnH"] >= 43.5, f"headerMin={metrics['minHeaderBtnH']:.1f}, sumMin={metrics['minSumBtnH']:.1f}")

                page.evaluate("window.history.replaceState(null, '', '#state=test-preserve')")
                page.locator('[data-testid="beam-mobile-summary"]').get_by_role("button", name="詳算 Workings").click()
                page.wait_for_timeout(450)
                jump_beam = page.evaluate("""() => {
                  const header = document.querySelector('[data-testid="app-sticky-header"]');
                  const target = document.getElementById('trace-beam.transfer.stm_strut_nodes');
                  return {
                    headerBottom: header.getBoundingClientRect().bottom,
                    targetTop: target.getBoundingClientRect().top,
                    hash: window.location.hash,
                  };
                }""")
                assert_ok(f"P2 {engine_name} {vw}x{vh} Beam Workings jump clears header & preserves #state=",
                          jump_beam["targetTop"] >= jump_beam["headerBottom"] - 2 and jump_beam["hash"] == "#state=test-preserve",
                          f"hdr={jump_beam['headerBottom']:.1f}, top={jump_beam['targetTop']:.1f}, hash={jump_beam['hash']}")

                page.locator('input[type="file"]').set_input_files(FIXTURES["TP-M800"])
                page.wait_for_selector('[data-testid="slab-mobile-summary"]')
                page.evaluate("window.scrollTo(0, 0)")
                page.wait_for_timeout(200)
                s_metrics = page.evaluate("""() => {
                  const header = document.querySelector('[data-testid="app-sticky-header"]');
                  const summary = document.querySelector('[data-testid="slab-mobile-summary"]');
                  const verdict = document.querySelector('[data-testid="slab-mobile-verdict"]');
                  return {
                    headerH: header.getBoundingClientRect().height,
                    summaryBottom: summary.getBoundingClientRect().bottom,
                    verdictText: verdict.textContent.trim(),
                    canvasCount: document.querySelectorAll('canvas').length,
                    overflow: document.documentElement.scrollWidth - window.innerWidth,
                  };
                }""")
                assert_ok(f"P2 {engine_name} {vw}x{vh} Slab TP-M800 first-screen FAIL without 3D & 0 overflow",
                          s_metrics["summaryBottom"] <= vh and s_metrics["canvasCount"] == 0 and "FAIL" in s_metrics["verdictText"] and s_metrics["overflow"] <= 1,
                          f"bot={s_metrics['summaryBottom']:.1f}, canvas={s_metrics['canvasCount']}, ov={s_metrics['overflow']}")

                page.locator('[data-testid="slab-mobile-summary"]').get_by_role("button", name="詳算 Workings").click()
                page.wait_for_timeout(450)
                jump_slab = page.evaluate("""() => {
                  const header = document.querySelector('[data-testid="app-sticky-header"]');
                  const target = document.getElementById('trace-slab.transfer.dual_punching');
                  return {
                    headerBottom: header.getBoundingClientRect().bottom,
                    targetTop: target.getBoundingClientRect().top,
                  };
                }""")
                assert_ok(f"P2 {engine_name} {vw}x{vh} Slab Workings jump clears header",
                          jump_slab["targetTop"] >= jump_slab["headerBottom"] - 2,
                          f"hdr={jump_slab['headerBottom']:.1f}, top={jump_slab['targetTop']:.1f}")
                assert_ok(f"P2 {engine_name} {vw}x{vh} zero console/page errors", len(errs) == 0, str(errs))
                ctx.close()
            browser.close()
finally:
    proc.terminate()
    proc.wait()

print(f"\nTOTAL CHECKS: {len(results['checks'])}, FAILURES: {len(results['errors'])}")
if results["errors"]:
    raise SystemExit(1)
