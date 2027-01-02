#!/usr/bin/env python3
"""
Generates crisp, print-optimized academic vector SVG diagrams into scripts/manual/diagrams/
for embedding directly into the Typst Professional University Textbook PDF.
"""
from __future__ import annotations

import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "scripts" / "manual" / "diagrams"

FONT = "Noto Sans CJK HK, DejaVu Sans, sans-serif"
MONO = "DejaVu Sans Mono, monospace"

DIAGRAMS: dict[str, str] = {
    "stress-block.svg": f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 230" width="680" height="230">
  <rect x="1" y="1" width="678" height="228" rx="8" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.2"/>
  <text x="85" y="22" text-anchor="middle" fill="#1a4b84" font-family="{FONT}" font-size="11" font-weight="700">1. Section 截面</text>
  <rect x="45" y="38" width="80" height="150" fill="#dbeafe" stroke="#1e293b" stroke-width="1.8"/>
  <line x1="28" y1="108" x2="640" y2="108" stroke="#64748b" stroke-dasharray="5 4" stroke-width="1"/>
  <text x="644" y="111" fill="#64748b" font-family="{MONO}" font-size="9.5">N.A.</text>
  <circle cx="62" cy="170" r="4.5" fill="#b91c1c"/>
  <circle cx="85" cy="170" r="4.5" fill="#b91c1c"/>
  <circle cx="108" cy="170" r="4.5" fill="#b91c1c"/>
  <text x="85" y="33" text-anchor="middle" fill="#1e293b" font-family="{MONO}" font-size="10">b</text>
  <line x1="134" y1="38" x2="134" y2="170" stroke="#1e293b" stroke-width="1"/>
  <line x1="130" y1="38" x2="138" y2="38" stroke="#1e293b" stroke-width="1"/>
  <line x1="130" y1="170" x2="138" y2="170" stroke="#1e293b" stroke-width="1"/>
  <text x="142" y="106" fill="#1e293b" font-family="{MONO}" font-size="10.5">d</text>
  <text x="85" y="206" text-anchor="middle" fill="#b91c1c" font-family="{FONT}" font-size="10" font-weight="700">As (Tension)</text>

  <text x="275" y="22" text-anchor="middle" fill="#1a4b84" font-family="{FONT}" font-size="11" font-weight="700">2. Strain 應變平面</text>
  <line x1="275" y1="38" x2="275" y2="188" stroke="#1e293b" stroke-width="1.2"/>
  <polygon points="275,38 220,38 275,108" fill="#dbeafe" stroke="#2563eb" stroke-width="1.5"/>
  <polygon points="275,108 275,170 335,170" fill="#fee2e2" stroke="#b91c1c" stroke-width="1.5"/>
  <text x="220" y="32" text-anchor="middle" fill="#2563eb" font-family="{MONO}" font-size="10">εcu = 0.0035</text>
  <text x="335" y="185" text-anchor="middle" fill="#b91c1c" font-family="{MONO}" font-size="10">εs ≥ εy</text>
  <line x1="205" y1="38" x2="205" y2="108" stroke="#64748b" stroke-width="1"/>
  <text x="197" y="77" text-anchor="end" fill="#64748b" font-family="{MONO}" font-size="10">x</text>

  <text x="505" y="22" text-anchor="middle" fill="#1a4b84" font-family="{FONT}" font-size="11" font-weight="700">3. Stress Block 等效應力塊 (Fig. 6.1)</text>
  <line x1="435" y1="38" x2="435" y2="188" stroke="#1e293b" stroke-width="1.2"/>
  <rect x="435" y="38" width="95" height="63" fill="#fef3c7" stroke="#b45309" stroke-width="1.8"/>
  <text x="482" y="32" text-anchor="middle" fill="#b45309" font-family="{MONO}" font-size="10" font-weight="700">0.45 fcu</text>
  <text x="540" y="54" fill="#b45309" font-family="{MONO}" font-size="10">s = 0.9x</text>
  <line x1="538" y1="69" x2="574" y2="69" stroke="#b45309" stroke-width="2.2"/>
  <polygon points="535,69 545,64 545,74" fill="#b45309"/>
  <text x="580" y="65" fill="#b45309" font-family="{MONO}" font-size="9.5" font-weight="700">Fc = 0.45 fcu</text>
  <text x="580" y="78" fill="#b45309" font-family="{MONO}" font-size="9.5" font-weight="700">× b (0.9x)</text>
  <line x1="435" y1="170" x2="515" y2="170" stroke="#b91c1c" stroke-width="2.2"/>
  <polygon points="520,170 510,165 510,175" fill="#b91c1c"/>
  <text x="526" y="174" fill="#b91c1c" font-family="{MONO}" font-size="10" font-weight="700">Fs = 0.87 fy As</text>
  <line x1="415" y1="69" x2="415" y2="170" stroke="#15803d" stroke-width="1.4"/>
  <line x1="410" y1="69" x2="420" y2="69" stroke="#15803d" stroke-width="1.4"/>
  <line x1="410" y1="170" x2="420" y2="170" stroke="#15803d" stroke-width="1.4"/>
  <text x="408" y="124" text-anchor="end" fill="#15803d" font-family="{MONO}" font-size="10" font-weight="700">z = d−0.45x</text>
</svg>""",
    "flanged-beam.svg": f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 220" width="680" height="220">
  <rect x="1" y="1" width="678" height="218" rx="8" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.2"/>
  <text x="165" y="20" text-anchor="middle" fill="#1a4b84" font-family="{FONT}" font-size="11" font-weight="700">Cl. 5.2.1.2 有效翼緣寬度 beff</text>
  <rect x="28" y="46" width="274" height="36" fill="#f1f5f9" stroke="#64748b" stroke-dasharray="4 3" stroke-width="1.2"/>
  <rect x="65" y="46" width="200" height="36" fill="#fef3c7" stroke="#b45309" stroke-width="1.8"/>
  <rect x="140" y="82" width="50" height="96" fill="#dbeafe" stroke="#2563eb" stroke-width="1.8"/>
  <line x1="65" y1="35" x2="265" y2="35" stroke="#b45309" stroke-width="1.3"/>
  <text x="165" y="31" text-anchor="middle" fill="#b45309" font-family="{MONO}" font-size="10" font-weight="700">beff = bw + beff,1 + beff,2</text>
  <text x="18" y="67" text-anchor="middle" fill="#1e293b" font-family="{MONO}" font-size="9.5">hf</text>
  <text x="165" y="194" text-anchor="middle" fill="#2563eb" font-family="{MONO}" font-size="10" font-weight="700">bw</text>
  <text x="235" y="96" text-anchor="middle" fill="#475569" font-family="{MONO}" font-size="9.5">bi (clear slab)</text>
  <circle cx="152" cy="162" r="4" fill="#b91c1c"/><circle cx="165" cy="162" r="4" fill="#b91c1c"/><circle cx="178" cy="162" r="4" fill="#b91c1c"/>

  <text x="498" y="20" text-anchor="middle" fill="#1a4b84" font-family="{FONT}" font-size="11" font-weight="700">抗彎壓區兩類狀態 (Stress Block Regimes)</text>
  <rect x="342" y="38" width="150" height="162" rx="6" fill="#f0fdf4" stroke="#15803d" stroke-width="1.2"/>
  <text x="417" y="56" text-anchor="middle" fill="#15803d" font-family="{MONO}" font-size="10.5" font-weight="700">Case 1: 0.9x ≤ hf</text>
  <rect x="364" y="68" width="106" height="22" fill="#fef3c7" stroke="#b45309" stroke-width="1.4"/>
  <rect x="364" y="68" width="106" height="14" fill="#86efac" fill-opacity="0.65"/>
  <rect x="404" y="90" width="26" height="58" fill="none" stroke="#1e293b" stroke-width="1.2"/>
  <text x="417" y="168" text-anchor="middle" fill="#1e293b" font-family="{FONT}" font-size="9.5">壓區全在翼緣內</text>
  <text x="417" y="182" text-anchor="middle" fill="#475569" font-family="{FONT}" font-size="9">按寬度 b = beff 矩形設計</text>
  <text x="417" y="194" text-anchor="middle" fill="#475569" font-family="{FONT}" font-size="8.5">(PolyU Lec 5 AB 跨中)</text>

  <rect x="508" y="38" width="154" height="162" rx="6" fill="#fef2f2" stroke="#b91c1c" stroke-width="1.2"/>
  <text x="585" y="56" text-anchor="middle" fill="#b91c1c" font-family="{MONO}" font-size="10.5" font-weight="700">Case 2: 0.9x &gt; hf</text>
  <rect x="532" y="68" width="106" height="22" fill="#fef3c7" stroke="#b45309" stroke-width="1.4"/>
  <rect x="572" y="90" width="26" height="58" fill="none" stroke="#1e293b" stroke-width="1.2"/>
  <rect x="572" y="90" width="26" height="20" fill="#fca5a5" fill-opacity="0.7"/>
  <text x="585" y="168" text-anchor="middle" fill="#1e293b" font-family="{FONT}" font-size="9.5">壓區伸入梁腹 bw</text>
  <text x="585" y="182" text-anchor="middle" fill="#475569" font-family="{FONT}" font-size="9">分解翼緣 Mf + 梁腹 Mw</text>
  <text x="585" y="194" text-anchor="middle" fill="#475569" font-family="{FONT}" font-size="8.5">(支座負彎矩按矩形 bw)</text>
</svg>""",
    "continuous-tbeam-abcd.svg": f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 210" width="680" height="210">
  <rect x="1" y="1" width="678" height="208" rx="8" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.2"/>
  <text x="340" y="20" text-anchor="middle" fill="#1a4b84" font-family="{FONT}" font-size="11.5" font-weight="700">PolyU CSE30310 連續三跨 T 形梁 ABCD（3 × 5.0 m · Table 6.6 彎矩包絡）</text>
  <line x1="50" y1="110" x2="630" y2="110" stroke="#1e293b" stroke-width="2.2"/>
  <polygon points="50,110 42,125 58,125" fill="#1a4b84"/><text x="50" y="140" text-anchor="middle" fill="#1e293b" font-family="{FONT}" font-size="11" font-weight="700">A</text>
  <polygon points="243,110 235,125 251,125" fill="#1a4b84"/><text x="243" y="140" text-anchor="middle" fill="#1e293b" font-family="{FONT}" font-size="11" font-weight="700">B</text>
  <polygon points="437,110 429,125 445,125" fill="#1a4b84"/><text x="437" y="140" text-anchor="middle" fill="#1e293b" font-family="{FONT}" font-size="11" font-weight="700">C</text>
  <polygon points="630,110 622,125 638,125" fill="#1a4b84"/><text x="630" y="140" text-anchor="middle" fill="#1e293b" font-family="{FONT}" font-size="11" font-weight="700">D</text>
  <path d="M 50 110 Q 146 182 243 44 Q 340 168 437 44 Q 534 182 630 110" fill="none" stroke="#b91c1c" stroke-width="2.4"/>
  <text x="146" y="176" text-anchor="middle" fill="#15803d" font-family="{FONT}" font-size="10" font-weight="700">+428 kNm (T-Beam · 4T25)</text>
  <text x="340" y="164" text-anchor="middle" fill="#15803d" font-family="{FONT}" font-size="10" font-weight="700">+333 kNm (T-Beam · 3T25)</text>
  <text x="534" y="176" text-anchor="middle" fill="#15803d" font-family="{FONT}" font-size="10" font-weight="700">+428 kNm (T-Beam · 4T25)</text>
  <text x="243" y="38" text-anchor="middle" fill="#b91c1c" font-family="{FONT}" font-size="10" font-weight="700">−523 kNm (Rect bw · 6T25 頂筋)</text>
  <text x="437" y="38" text-anchor="middle" fill="#b91c1c" font-family="{FONT}" font-size="10" font-weight="700">−523 kNm (Rect bw · 6T25 頂筋)</text>
  <text x="146" y="198" text-anchor="middle" fill="#475569" font-family="{MONO}" font-size="9.5">L = 5.0 m</text>
  <text x="340" y="198" text-anchor="middle" fill="#475569" font-family="{MONO}" font-size="9.5">L = 5.0 m</text>
  <text x="534" y="198" text-anchor="middle" fill="#475569" font-family="{MONO}" font-size="9.5">L = 5.0 m</text>
</svg>""",
    "shear-truss.svg": f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 220" width="680" height="220">
  <rect x="1" y="1" width="678" height="218" rx="8" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.2"/>
  <text x="175" y="20" text-anchor="middle" fill="#1a4b84" font-family="{FONT}" font-size="11" font-weight="700">1. 梁 45° 抗剪桁架類比 (Cl. 6.1.2.5)</text>
  <rect x="25" y="45" width="300" height="120" fill="#eff6ff" stroke="#1e293b" stroke-width="1.6"/>
  <line x1="60" y1="55" x2="120" y2="155" stroke="#b45309" stroke-width="2" stroke-dasharray="5 3"/>
  <line x1="120" y1="55" x2="180" y2="155" stroke="#b45309" stroke-width="2" stroke-dasharray="5 3"/>
  <line x1="180" y1="55" x2="240" y2="155" stroke="#b45309" stroke-width="2" stroke-dasharray="5 3"/>
  <line x1="240" y1="55" x2="300" y2="155" stroke="#b45309" stroke-width="2" stroke-dasharray="5 3"/>
  <line x1="120" y1="55" x2="120" y2="155" stroke="#15803d" stroke-width="2.2"/>
  <line x1="180" y1="55" x2="180" y2="155" stroke="#15803d" stroke-width="2.2"/>
  <line x1="240" y1="55" x2="240" y2="155" stroke="#15803d" stroke-width="2.2"/>
  <line x1="35" y1="155" x2="315" y2="155" stroke="#b91c1c" stroke-width="2.6"/>
  <text x="175" y="184" text-anchor="middle" fill="#475569" font-family="{FONT}" font-size="9.5">斜壓混凝土壓桿 (45°) ＋ 受拉豎向箍筋 Asv/sv</text>
  <text x="175" y="199" text-anchor="middle" fill="#b45309" font-family="{MONO}" font-size="9.5">v ≤ min(0.8√fcu, 7.0 MPa) · Table 6.3</text>

  <text x="515" y="20" text-anchor="middle" fill="#1a4b84" font-family="{FONT}" font-size="11" font-weight="700">2. 沖切周長 u0 / u1 與 6d 開孔扣減 (Fig. 6.14)</text>
  <rect x="430" y="48" width="150" height="120" fill="none" stroke="#2563eb" stroke-width="2" stroke-dasharray="6 3"/>
  <rect x="480" y="88" width="50" height="40" fill="#fef3c7" stroke="#b45309" stroke-width="2"/>
  <text x="505" y="112" text-anchor="middle" fill="#1e293b" font-family="{FONT}" font-size="9.5" font-weight="700">Col u0</text>
  <rect x="598" y="84" width="38" height="36" fill="#fee2e2" stroke="#b91c1c" stroke-width="1.6"/>
  <text x="617" y="106" text-anchor="middle" fill="#b91c1c" font-family="{FONT}" font-size="8.5" font-weight="700">Opening</text>
  <line x1="505" y1="108" x2="598" y2="84" stroke="#b91c1c" stroke-width="1.2" stroke-dasharray="3 2"/>
  <line x1="505" y1="108" x2="598" y2="120" stroke="#b91c1c" stroke-width="1.2" stroke-dasharray="3 2"/>
  <line x1="580" y1="88" x2="580" y2="118" stroke="#b91c1c" stroke-width="4"/>
  <text x="505" y="42" text-anchor="middle" fill="#2563eb" font-family="{MONO}" font-size="9.5">u1 (1.5d from col face)</text>
  <text x="515" y="190" text-anchor="middle" fill="#b91c1c" font-family="{FONT}" font-size="9.5">紅段為開孔射線遮蔽無效周長 (扣除 u_ded)</text>
</svg>""",
    "column-interaction.svg": f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 230" width="680" height="230">
  <rect x="1" y="1" width="678" height="228" rx="8" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.2"/>
  <text x="340" y="20" text-anchor="middle" fill="#1a4b84" font-family="{FONT}" font-size="11.5" font-weight="700">鋼筋混凝土柱軸力—彎矩（N–M）承載力包絡與長細柱二階路徑 (Cl. 6.2.1)</text>
  <line x1="110" y1="36" x2="110" y2="196" stroke="#1e293b" stroke-width="1.6"/>
  <line x1="110" y1="196" x2="420" y2="196" stroke="#1e293b" stroke-width="1.6"/>
  <text x="98" y="42" text-anchor="end" fill="#1e293b" font-family="{FONT}" font-size="10.5" font-weight="700">N (kN)</text>
  <text x="424" y="200" fill="#1e293b" font-family="{FONT}" font-size="10.5" font-weight="700">M (kNm)</text>
  <path d="M 110 48 L 190 48 C 285 52, 360 88, 362 126 C 362 162, 275 186, 210 196" fill="#dbeafe" fill-opacity="0.65" stroke="#2563eb" stroke-width="2.4"/>
  <circle cx="361" cy="126" r="5" fill="#b45309"/>
  <line x1="110" y1="126" x2="361" y2="126" stroke="#b45309" stroke-dasharray="4 3" stroke-width="1.2"/>
  <text x="372" y="130" fill="#b45309" font-family="{FONT}" font-size="9.5" font-weight="700">平衡點 Balanced</text>
  <text x="195" y="74" fill="#1a4b84" font-family="{FONT}" font-size="9.5" font-weight="700">大軸壓／混凝土壓控區</text>
  <text x="195" y="166" fill="#15803d" font-family="{FONT}" font-size="9.5" font-weight="700">受拉鋼筋先屈服區</text>
  <line x1="110" y1="196" x2="225" y2="96" stroke="#15803d" stroke-width="2"/>
  <circle cx="225" cy="96" r="4.5" fill="#15803d"/>
  <line x1="225" y1="96" x2="305" y2="96" stroke="#b91c1c" stroke-width="2.2"/>
  <polygon points="310,96 300,91 300,101" fill="#b91c1c"/>
  <circle cx="310" cy="96" r="4.5" fill="#b91c1c"/>
  <text x="268" y="88" text-anchor="middle" fill="#b91c1c" font-family="{FONT}" font-size="9.5" font-weight="700">+Madd (長細二階)</text>
  <rect x="465" y="48" width="198" height="138" rx="6" fill="#f8fafc" stroke="#cbd5e1"/>
  <text x="478" y="70" fill="#1e293b" font-family="{FONT}" font-size="10.5" font-weight="700">關鍵判定準則：</text>
  <text x="478" y="92" fill="#475569" font-family="{FONT}" font-size="9.5">• 短柱 Short: le/h &lt; 15 (有支撐)</text>
  <text x="478" y="110" fill="#475569" font-family="{FONT}" font-size="9.5">• 最小偏心: e_min = min(0.05h, 20)</text>
  <text x="478" y="128" fill="#475569" font-family="{FONT}" font-size="9.5">• 雙向彎矩: Eq. 6.53 係數 β</text>
  <text x="478" y="146" fill="#475569" font-family="{FONT}" font-size="9.5">• 軸壓比紅線: Ncr ≤ 0.75 (Eq. 9.6)</text>
  <text x="478" y="166" fill="#b91c1c" font-family="{FONT}" font-size="9.5" font-weight="700">• 原始 DCR &gt; 1.0000 必判 FAIL</text>
</svg>""",
    "prestressed-concept.svg": f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 225" width="680" height="225">
  <rect x="1" y="1" width="678" height="223" rx="8" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.2"/>
  <text x="175" y="20" text-anchor="middle" fill="#1a4b84" font-family="{FONT}" font-size="11" font-weight="700">(a) 彈性應力疊加 (P/A ± Pe/Z ± M/Z)</text>
  <rect x="26" y="48" width="44" height="105" fill="#dbeafe" stroke="#2563eb" stroke-width="1.4"/>
  <text x="48" y="168" text-anchor="middle" fill="#2563eb" font-family="{MONO}" font-size="9.5">+P/A</text>
  <text x="82" y="105" text-anchor="middle" fill="#1e293b" font-family="{FONT}" font-size="13" font-weight="700">+</text>
  <line x1="120" y1="48" x2="120" y2="153" stroke="#1e293b" stroke-width="1"/>
  <polygon points="120,48 96,48 120,100" fill="#fee2e2" stroke="#b91c1c" stroke-width="1.3"/>
  <polygon points="120,100 120,153 152,153" fill="#dbeafe" stroke="#2563eb" stroke-width="1.3"/>
  <text x="122" y="168" text-anchor="middle" fill="#b45309" font-family="{MONO}" font-size="9.5">∓Pe/Z</text>
  <text x="166" y="105" text-anchor="middle" fill="#1e293b" font-family="{FONT}" font-size="13" font-weight="700">+</text>
  <line x1="208" y1="48" x2="208" y2="153" stroke="#1e293b" stroke-width="1"/>
  <polygon points="208,48 242,48 208,100" fill="#dbeafe" stroke="#2563eb" stroke-width="1.3"/>
  <polygon points="208,100 208,153 176,153" fill="#fee2e2" stroke="#b91c1c" stroke-width="1.3"/>
  <text x="208" y="168" text-anchor="middle" fill="#1e293b" font-family="{MONO}" font-size="9.5">±M/Z</text>
  <text x="258" y="105" text-anchor="middle" fill="#1e293b" font-family="{FONT}" font-size="13" font-weight="700">=</text>
  <polygon points="274,48 332,48 294,153 274,153" fill="#dcfce7" stroke="#15803d" stroke-width="1.8"/>
  <text x="303" y="168" text-anchor="middle" fill="#15803d" font-family="{FONT}" font-size="9.5" font-weight="700">全截面受壓</text>
  <text x="175" y="196" text-anchor="middle" fill="#475569" font-family="{FONT}" font-size="9">抵消外荷載底緣拉應力，保持無裂縫高剛度 EI</text>

  <text x="515" y="20" text-anchor="middle" fill="#1a4b84" font-family="{FONT}" font-size="11" font-weight="700">(b) 拋物線鋼束荷載平衡 (wp = 8Pe/L²)</text>
  <rect x="372" y="68" width="286" height="58" fill="#eff6ff" stroke="#1e293b" stroke-width="1.6"/>
  <line x1="364" y1="97" x2="664" y2="97" stroke="#64748b" stroke-dasharray="4 3" stroke-width="1"/>
  <path d="M 372 97 Q 515 142 658 97" fill="none" stroke="#b45309" stroke-width="2.8"/>
  <g stroke="#15803d" stroke-width="1.6" fill="#15803d">
    <line x1="415" y1="158" x2="415" y2="134"/><polygon points="415,130 411.5,138 418.5,138"/>
    <line x1="455" y1="158" x2="455" y2="134"/><polygon points="455,130 451.5,138 458.5,138"/>
    <line x1="495" y1="158" x2="495" y2="134"/><polygon points="495,130 491.5,138 498.5,138"/>
    <line x1="535" y1="158" x2="535" y2="134"/><polygon points="535,130 531.5,138 538.5,138"/>
    <line x1="575" y1="158" x2="575" y2="134"/><polygon points="575,130 571.5,138 578.5,138"/>
    <line x1="615" y1="158" x2="615" y2="134"/><polygon points="615,130 611.5,138 618.5,138"/>
  </g>
  <g stroke="#b91c1c" stroke-width="1.5" fill="#b91c1c">
    <line x1="415" y1="36" x2="415" y2="60"/><polygon points="415,64 411.5,56 418.5,56"/>
    <line x1="465" y1="36" x2="465" y2="60"/><polygon points="465,64 461.5,56 468.5,56"/>
    <line x1="515" y1="36" x2="515" y2="60"/><polygon points="515,64 511.5,56 518.5,56"/>
    <line x1="565" y1="36" x2="565" y2="60"/><polygon points="565,64 561.5,56 568.5,56"/>
    <line x1="615" y1="36" x2="615" y2="60"/><polygon points="615,64 611.5,56 618.5,56"/>
  </g>
  <text x="515" y="176" text-anchor="middle" fill="#15803d" font-family="{MONO}" font-size="10" font-weight="700">等效向上平衡均布荷載 wp = 8Pe / L²</text>
  <text x="515" y="196" text-anchor="middle" fill="#475569" font-family="{FONT}" font-size="9">跨中下垂偏心距 e 產生向上反拱，抵消恆載自重撓度</text>
</svg>""",
}


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for name, svg in DIAGRAMS.items():
        (OUT_DIR / name).write_text(svg.strip() + "\n", encoding="utf-8")
    print(f"[generate_manual_diagrams] Wrote {len(DIAGRAMS)} vector SVG diagrams to {OUT_DIR}")


if __name__ == "__main__":
    main()
