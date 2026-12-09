# Original 44-row D1 matrix

Every row retains the original name and predicate. PASS records automated assertion execution only.

| Row | Original check | Result | Observed detail |
|---:|---|---|---|
| 1 | Version badge displays v0.16.0 | PASS | v0.16.0 in header |
| 2 | P0 Desktop Transfer Beam preset honest verdict | PASS | LOCAL PASS · GLOBAL NOT ASSESSED |
| 3 | P0 A4 PDF Transfer Beam preset has single-line Status: NOT ASSESSED & v0.16.0 | PASS | Status: NOT ASSESSED + v0.16.0 in PDF |
| 4 | P0+P1 Import TB-ENV-AB -> FAIL on screen | PASS | TB FAIL |
| 5 | P0+P1 Import TB-ENV-AB -> FAIL in A4 PDF + LC-B | PASS | Status: FAIL + LC-B in PDF |
| 6 | P0 Desktop Transfer Plate preset honest verdict | PASS | LOCAL PASS · GLOBAL NOT ASSESSED |
| 7 | P0 A4 PDF Transfer Plate preset has single-line Status: NOT ASSESSED & v0.16.0 | PASS | Status: NOT ASSESSED + v0.16.0 in PDF |
| 8 | P0+P1 Import TP-M800 -> FAIL on screen | PASS | TP FAIL |
| 9 | P0+P1 Import TP-M800 -> FAIL in A4 PDF with Mt=800 | PASS | Status: FAIL + Mt=800.0 kNm in PDF |
| 10 | P1 Import TP04-corner -> NOT ASSESSED (never PASS) | PASS | LOCAL NOT_ASSESSED · GLOBAL NOT ASSESSED |
| 11 | P1 Import TP08-opening -> shows Fig. 6.14 deduction 1651.3 mm | PASS | 1651.3 mm |
| 12 | Desktop Chromium zero console/page errors | PASS | [] |
| 13 | P2 chromium 390x844 Beam slim header (<=120px) | PASS | headerH=105.0px |
| 14 | P2 chromium 390x844 Beam first-screen results visible without 3D | PASS | top=130.5, bot=354.1, canvas=0 |
| 15 | P2 chromium 390x844 Beam zero horizontal overflow | PASS | overflow=0px |
| 16 | P2 chromium 390x844 Beam tap targets >= 44px | PASS | headerMin=44.0, sumMin=44.0 |
| 17 | P2 chromium 390x844 Beam Workings jump clears header & preserves #state= | PASS | hdr=105.0, top=115.5, hash=#state=test-preserve |
| 18 | P2 chromium 390x844 Slab TP-M800 first-screen FAIL without 3D & 0 overflow | PASS | bot=369.2, canvas=0, ov=0 |
| 19 | P2 chromium 390x844 Slab Workings jump clears header | PASS | hdr=105.0, top=114.8 |
| 20 | P2 chromium 390x844 zero console/page errors | PASS | [] |
| 21 | P2 chromium 360x800 Beam slim header (<=120px) | PASS | headerH=105.0px |
| 22 | P2 chromium 360x800 Beam first-screen results visible without 3D | PASS | top=130.5, bot=369.2, canvas=0 |
| 23 | P2 chromium 360x800 Beam zero horizontal overflow | PASS | overflow=0px |
| 24 | P2 chromium 360x800 Beam tap targets >= 44px | PASS | headerMin=44.0, sumMin=44.0 |
| 25 | P2 chromium 360x800 Beam Workings jump clears header & preserves #state= | PASS | hdr=105.0, top=114.7, hash=#state=test-preserve |
| 26 | P2 chromium 360x800 Slab TP-M800 first-screen FAIL without 3D & 0 overflow | PASS | bot=369.2, canvas=0, ov=0 |
| 27 | P2 chromium 360x800 Slab Workings jump clears header | PASS | hdr=105.0, top=115.3 |
| 28 | P2 chromium 360x800 zero console/page errors | PASS | [] |
| 29 | P2 webkit 390x844 Beam slim header (<=120px) | PASS | headerH=105.0px |
| 30 | P2 webkit 390x844 Beam first-screen results visible without 3D | PASS | top=130.5, bot=354.1, canvas=0 |
| 31 | P2 webkit 390x844 Beam zero horizontal overflow | PASS | overflow=0px |
| 32 | P2 webkit 390x844 Beam tap targets >= 44px | PASS | headerMin=44.0, sumMin=44.0 |
| 33 | P2 webkit 390x844 Beam Workings jump clears header & preserves #state= | PASS | hdr=105.0, top=115.1, hash=#state=test-preserve |
| 34 | P2 webkit 390x844 Slab TP-M800 first-screen FAIL without 3D & 0 overflow | PASS | bot=369.2, canvas=0, ov=0 |
| 35 | P2 webkit 390x844 Slab Workings jump clears header | PASS | hdr=105.0, top=115.8 |
| 36 | P2 webkit 390x844 zero console/page errors | PASS | [] |
| 37 | P2 webkit 360x800 Beam slim header (<=120px) | PASS | headerH=105.0px |
| 38 | P2 webkit 360x800 Beam first-screen results visible without 3D | PASS | top=130.5, bot=369.2, canvas=0 |
| 39 | P2 webkit 360x800 Beam zero horizontal overflow | PASS | overflow=0px |
| 40 | P2 webkit 360x800 Beam tap targets >= 44px | PASS | headerMin=44.0, sumMin=44.0 |
| 41 | P2 webkit 360x800 Beam Workings jump clears header & preserves #state= | PASS | hdr=105.0, top=115.5, hash=#state=test-preserve |
| 42 | P2 webkit 360x800 Slab TP-M800 first-screen FAIL without 3D & 0 overflow | PASS | bot=369.2, canvas=0, ov=0 |
| 43 | P2 webkit 360x800 Slab Workings jump clears header | PASS | hdr=105.0, top=115.3 |
| 44 | P2 webkit 360x800 zero console/page errors | PASS | [] |
