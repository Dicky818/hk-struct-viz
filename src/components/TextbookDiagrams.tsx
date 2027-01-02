import type { TextbookDiagramId } from '../data/textbookTypes';

interface TextbookDiagramProps {
  id: TextbookDiagramId;
  paperMode: boolean;
}

export function TextbookDiagram({ id, paperMode }: TextbookDiagramProps) {
  const palette = paperMode
    ? {
        bg: '#ffffff',
        border: '#cbd5e1',
        ink: '#1e293b',
        muted: '#475569',
        navy: '#1a4b84',
        blueFill: '#dbeafe',
        blueStroke: '#2563eb',
        amberFill: '#fef3c7',
        amberStroke: '#b45309',
        redFill: '#fee2e2',
        redStroke: '#b91c1c',
        greenFill: '#dcfce7',
        greenStroke: '#15803d',
        grid: '#e2e8f0',
      }
    : {
        bg: '#0f172a',
        border: '#334155',
        ink: '#e2e8f0',
        muted: '#94a3b8',
        navy: '#38bdf8',
        blueFill: 'rgba(56,189,248,0.18)',
        blueStroke: '#38bdf8',
        amberFill: 'rgba(245,158,11,0.18)',
        amberStroke: '#f59e0b',
        redFill: 'rgba(244,63,94,0.2)',
        redStroke: '#fb7185',
        greenFill: 'rgba(34,197,94,0.18)',
        greenStroke: '#4ade80',
        grid: '#1e293b',
      };

  const commonClass = 'w-full h-auto rounded-lg border';

  if (id === 'stress-block') {
    return (
      <svg
        viewBox="0 0 680 230"
        className={commonClass}
        style={{ background: palette.bg, borderColor: palette.border }}
        role="img"
        aria-label="HKCP-2013 Concrete strain compatibility and simplified rectangular stress block"
        data-testid="textbook-diagram-stress-block"
      >
        {/* 1. Cross Section */}
        <text x="85" y="22" textAnchor="middle" fill={palette.navy} fontSize="11" fontWeight="700">1. Section 截面</text>
        <rect x="45" y="38" width="80" height="150" fill={palette.blueFill} stroke={palette.ink} strokeWidth="1.8" />
        {/* Neutral axis line */}
        <line x1="28" y1="108" x2="640" y2="108" stroke={palette.muted} strokeDasharray="5 4" strokeWidth="1" />
        <text x="644" y="111" fill={palette.muted} fontSize="9.5" fontFamily="monospace">N.A.</text>
        {/* Rebar dots */}
        <circle cx="62" cy="170" r="4.5" fill={palette.redStroke} />
        <circle cx="85" cy="170" r="4.5" fill={palette.redStroke} />
        <circle cx="108" cy="170" r="4.5" fill={palette.redStroke} />
        {/* Dimensions */}
        <text x="85" y="33" textAnchor="middle" fill={palette.ink} fontSize="10" fontFamily="monospace">b</text>
        <line x1="134" y1="38" x2="134" y2="170" stroke={palette.ink} strokeWidth="1" />
        <line x1="130" y1="38" x2="138" y2="38" stroke={palette.ink} strokeWidth="1" />
        <line x1="130" y1="170" x2="138" y2="170" stroke={palette.ink} strokeWidth="1" />
        <text x="142" y="106" fill={palette.ink} fontSize="10.5" fontFamily="monospace">d</text>
        <text x="85" y="205" textAnchor="middle" fill={palette.redStroke} fontSize="10" fontWeight="600">As (Tension)</text>

        {/* 2. Strain Diagram */}
        <text x="275" y="22" textAnchor="middle" fill={palette.navy} fontSize="11" fontWeight="700">2. Strain 應變平面</text>
        <line x1="275" y1="38" x2="275" y2="188" stroke={palette.ink} strokeWidth="1.2" />
        <polygon points="275,38 220,38 275,108" fill={palette.blueFill} stroke={palette.blueStroke} strokeWidth="1.5" />
        <polygon points="275,108 275,170 335,170" fill={palette.redFill} stroke={palette.redStroke} strokeWidth="1.5" />
        <text x="220" y="32" textAnchor="middle" fill={palette.blueStroke} fontSize="10" fontFamily="monospace">εcu = 0.0035</text>
        <text x="335" y="185" textAnchor="middle" fill={palette.redStroke} fontSize="10" fontFamily="monospace">εs ≥ εy</text>
        <line x1="205" y1="38" x2="205" y2="108" stroke={palette.muted} strokeWidth="1" />
        <text x="197" y="77" textAnchor="end" fill={palette.muted} fontSize="10" fontFamily="monospace">x</text>

        {/* 3. Simplified Rectangular Stress Block */}
        <text x="505" y="22" textAnchor="middle" fill={palette.navy} fontSize="11" fontWeight="700">3. Stress Block 等效應力塊 (Fig. 6.1)</text>
        <line x1="435" y1="38" x2="435" y2="188" stroke={palette.ink} strokeWidth="1.2" />
        <rect x="435" y="38" width="95" height="63" fill={palette.amberFill} stroke={palette.amberStroke} strokeWidth="1.8" />
        <text x="482" y="32" textAnchor="middle" fill={palette.amberStroke} fontSize="10" fontWeight="700" fontFamily="monospace">0.45 fcu</text>
        <text x="540" y="72" fill={palette.amberStroke} fontSize="10" fontFamily="monospace">s = 0.9x</text>
        {/* Force vectors Fc and Fs */}
        <line x1="538" y1="69" x2="574" y2="69" stroke={palette.amberStroke} strokeWidth="2.2" />
        <polygon points="535,69 545,64 545,74" fill={palette.amberStroke} />
        <text x="580" y="65" fill={palette.amberStroke} fontSize="9.5" fontWeight="700" fontFamily="monospace">Fc = 0.45 fcu</text>
        <text x="580" y="78" fill={palette.amberStroke} fontSize="9.5" fontWeight="700" fontFamily="monospace">× b (0.9x)</text>

        <line x1="435" y1="170" x2="515" y2="170" stroke={palette.redStroke} strokeWidth="2.2" />
        <polygon points="520,170 510,165 510,175" fill={palette.redStroke} />
        <text x="526" y="174" fill={palette.redStroke} fontSize="10.5" fontWeight="700">Fs = 0.87 fy As</text>

        {/* Lever arm z */}
        <line x1="415" y1="69" x2="415" y2="170" stroke={palette.greenStroke} strokeWidth="1.4" />
        <line x1="410" y1="69" x2="420" y2="69" stroke={palette.greenStroke} strokeWidth="1.4" />
        <line x1="410" y1="170" x2="420" y2="170" stroke={palette.greenStroke} strokeWidth="1.4" />
        <text x="408" y="124" textAnchor="end" fill={palette.greenStroke} fontSize="10.5" fontWeight="700" fontFamily="monospace">z = d−0.45x</text>
      </svg>
    );
  }

  if (id === 'flanged-beam') {
    return (
      <svg
        viewBox="0 0 680 220"
        className={commonClass}
        style={{ background: palette.bg, borderColor: palette.border }}
        role="img"
        aria-label="T-beam effective flange width and neutral axis regimes"
        data-testid="textbook-diagram-flanged-beam"
      >
        {/* Left: Effective Flange Width Geometry */}
        <text x="165" y="20" textAnchor="middle" fill={palette.navy} fontSize="11" fontWeight="700">Cl. 5.2.1.2 有效翼緣寬度 beff</text>
        {/* Full tributary slab dashed */}
        <rect x="28" y="46" width="274" height="36" fill={palette.grid} fillOpacity="0.45" stroke={palette.muted} strokeDasharray="4 3" strokeWidth="1.2" />
        {/* Effective flange */}
        <rect x="65" y="46" width="200" height="36" fill={palette.amberFill} stroke={palette.amberStroke} strokeWidth="1.8" />
        {/* Web */}
        <rect x="140" y="82" width="50" height="96" fill={palette.blueFill} stroke={palette.blueStroke} strokeWidth="1.8" />
        {/* Dimension lines */}
        <line x1="65" y1="35" x2="265" y2="35" stroke={palette.amberStroke} strokeWidth="1.3" />
        <text x="165" y="31" textAnchor="middle" fill={palette.amberStroke} fontSize="10" fontWeight="700" fontFamily="monospace">beff = bw + beff,1 + beff,2</text>
        <text x="20" y="67" textAnchor="middle" fill={palette.ink} fontSize="9.5" fontFamily="monospace">hf</text>
        <text x="165" y="194" textAnchor="middle" fill={palette.blueStroke} fontSize="10" fontWeight="700" fontFamily="monospace">bw</text>
        <text x="235" y="96" textAnchor="middle" fill={palette.muted} fontSize="9.5" fontFamily="monospace">bi (clear slab)</text>
        <circle cx="152" cy="162" r="4" fill={palette.redStroke} />
        <circle cx="165" cy="162" r="4" fill={palette.redStroke} />
        <circle cx="178" cy="162" r="4" fill={palette.redStroke} />

        {/* Right: Case 1 vs Case 2 */}
        <text x="495" y="20" textAnchor="middle" fill={palette.navy} fontSize="11" fontWeight="700">抗彎壓區兩類狀態 (Stress Block Regimes)</text>
        {/* Case 1 box */}
        <rect x="342" y="38" width="150" height="162" rx="6" fill={palette.greenFill} fillOpacity="0.35" stroke={palette.greenStroke} strokeWidth="1.2" />
        <text x="417" y="56" textAnchor="middle" fill={palette.greenStroke} fontSize="10.5" fontWeight="700">Case 1: 0.9x ≤ hf</text>
        <rect x="364" y="68" width="106" height="22" fill={palette.amberFill} stroke={palette.amberStroke} strokeWidth="1.4" />
        <rect x="364" y="68" width="106" height="14" fill={palette.greenStroke} fillOpacity="0.35" />
        <rect x="404" y="90" width="26" height="58" fill="none" stroke={palette.ink} strokeWidth="1.2" />
        <text x="417" y="168" textAnchor="middle" fill={palette.ink} fontSize="9.5">壓區全在翼緣內</text>
        <text x="417" y="182" textAnchor="middle" fill={palette.muted} fontSize="9">按寬度 b = beff 矩形設計</text>
        <text x="417" y="194" textAnchor="middle" fill={palette.muted} fontSize="8.5">(PolyU Lec 5 AB 跨中)</text>

        {/* Case 2 box */}
        <rect x="508" y="38" width="154" height="162" rx="6" fill={palette.redFill} fillOpacity="0.28" stroke={palette.redStroke} strokeWidth="1.2" />
        <text x="585" y="56" textAnchor="middle" fill={palette.redStroke} fontSize="10.5" fontWeight="700">Case 2: 0.9x &gt; hf</text>
        <rect x="532" y="68" width="106" height="22" fill={palette.amberFill} stroke={palette.amberStroke} strokeWidth="1.4" />
        <rect x="572" y="90" width="26" height="58" fill="none" stroke={palette.ink} strokeWidth="1.2" />
        <rect x="572" y="90" width="26" height="20" fill={palette.redStroke} fillOpacity="0.35" />
        <text x="585" y="168" textAnchor="middle" fill={palette.ink} fontSize="9.5">壓區伸入梁腹 bw</text>
        <text x="585" y="182" textAnchor="middle" fill={palette.muted} fontSize="9">分解翼緣 Mf + 梁腹 Mw</text>
        <text x="585" y="194" textAnchor="middle" fill={palette.muted} fontSize="8.5">(支座負彎矩按矩形 bw)</text>
      </svg>
    );
  }

  if (id === 'continuous-tbeam-abcd') {
    return (
      <svg
        viewBox="0 0 680 210"
        className={commonClass}
        style={{ background: palette.bg, borderColor: palette.border }}
        role="img"
        aria-label="PolyU Lecture 5 three-span continuous T-beam ABCD moment envelope"
        data-testid="textbook-diagram-continuous-tbeam-abcd"
      >
        <text x="340" y="20" textAnchor="middle" fill={palette.navy} fontSize="11.5" fontWeight="700">
          PolyU CSE30310 連續三跨 T 形梁 ABCD（3 × 5.0 m · Table 6.6 彎矩包絡）
        </text>
        {/* Beam baseline */}
        <line x1="50" y1="110" x2="630" y2="110" stroke={palette.ink} strokeWidth="2.2" />
        {/* Supports A, B, C, D */}
        {[
          { x: 50, lbl: 'A' },
          { x: 243, lbl: 'B' },
          { x: 437, lbl: 'C' },
          { x: 630, lbl: 'D' },
        ].map((s) => (
          <g key={s.lbl}>
            <polygon points={`${s.x},110 ${s.x - 8},125 ${s.x + 8},125`} fill={palette.navy} />
            <text x={s.x} y="140" textAnchor="middle" fill={palette.ink} fontSize="11" fontWeight="700">{s.lbl}</text>
          </g>
        ))}
        {/* BMD Envelope (tension side down: hogging UP, sagging DOWN) */}
        <path
          d="M 50 110 Q 146 182 243 44 Q 340 168 437 44 Q 534 182 630 110"
          fill="none"
          stroke={palette.redStroke}
          strokeWidth="2.4"
        />
        {/* Shaded sagging & hogging labels */}
        <text x="146" y="176" textAnchor="middle" fill={palette.greenStroke} fontSize="10" fontWeight="700">+428 kNm (T-Beam · 4T25)</text>
        <text x="340" y="164" textAnchor="middle" fill={palette.greenStroke} fontSize="10" fontWeight="700">+333 kNm (T-Beam · 3T25)</text>
        <text x="534" y="176" textAnchor="middle" fill={palette.greenStroke} fontSize="10" fontWeight="700">+428 kNm (T-Beam · 4T25)</text>

        <text x="243" y="38" textAnchor="middle" fill={palette.redStroke} fontSize="10" fontWeight="700">−523 kNm (Rect bw · 6T25 頂筋)</text>
        <text x="437" y="38" textAnchor="middle" fill={palette.redStroke} fontSize="10" fontWeight="700">−523 kNm (Rect bw · 6T25 頂筋)</text>

        <text x="146" y="198" textAnchor="middle" fill={palette.muted} fontSize="9.5" fontFamily="monospace">L = 5.0 m</text>
        <text x="340" y="198" textAnchor="middle" fill={palette.muted} fontSize="9.5" fontFamily="monospace">L = 5.0 m</text>
        <text x="534" y="198" textAnchor="middle" fill={palette.muted} fontSize="9.5" fontFamily="monospace">L = 5.0 m</text>
      </svg>
    );
  }

  if (id === 'shear-truss') {
    return (
      <svg
        viewBox="0 0 680 220"
        className={commonClass}
        style={{ background: palette.bg, borderColor: palette.border }}
        role="img"
        aria-label="45-degree shear truss analogy and punching shear perimeter with Fig. 6.14 opening deduction"
        data-testid="textbook-diagram-shear-truss"
      >
        {/* Left: 45 deg Shear Truss */}
        <text x="175" y="20" textAnchor="middle" fill={palette.navy} fontSize="11" fontWeight="700">1. 梁 45° 抗剪桁架類比 (Cl. 6.1.2.5)</text>
        <rect x="25" y="45" width="300" height="120" fill={palette.blueFill} fillOpacity="0.4" stroke={palette.ink} strokeWidth="1.6" />
        {/* Compression diagonals */}
        {[60, 120, 180, 240].map((x) => (
          <line key={x} x1={x} y1="55" x2={x + 60} y2="155" stroke={palette.amberStroke} strokeWidth="2" strokeDasharray="5 3" />
        ))}
        {/* Vertical tension links */}
        {[120, 180, 240].map((x) => (
          <line key={`l${x}`} x1={x} y1="55" x2={x} y2="155" stroke={palette.greenStroke} strokeWidth="2.2" />
        ))}
        {/* Bottom tension chord */}
        <line x1="35" y1="155" x2="315" y2="155" stroke={palette.redStroke} strokeWidth="2.6" />
        <text x="175" y="184" textAnchor="middle" fill={palette.muted} fontSize="9.5">斜壓混凝土壓桿 (45°) ＋ 受拉豎向箍筋 Asv/sv</text>
        <text x="175" y="199" textAnchor="middle" fill={palette.amberStroke} fontSize="9.5" fontFamily="monospace">v ≤ min(0.8√fcu, 7.0 MPa) · Table 6.3</text>

        {/* Right: Punching Shear Perimeter u0, u1 & Fig. 6.14 Opening */}
        <text x="515" y="20" textAnchor="middle" fill={palette.navy} fontSize="11" fontWeight="700">2. 沖切周長 u0 / u1 與 6d 開孔扣減 (Fig. 6.14)</text>
        {/* 1.5d perimeter u1 */}
        <rect x="430" y="48" width="150" height="120" fill="none" stroke={palette.blueStroke} strokeWidth="2" strokeDasharray="6 3" />
        {/* Column u0 */}
        <rect x="480" y="88" width="50" height="40" fill={palette.amberFill} stroke={palette.amberStroke} strokeWidth="2" />
        <text x="505" y="112" textAnchor="middle" fill={palette.ink} fontSize="9.5" fontWeight="700">Col u0</text>
        {/* Opening */}
        <rect x="598" y="84" width="38" height="36" fill={palette.redFill} stroke={palette.redStroke} strokeWidth="1.6" />
        <text x="617" y="106" textAnchor="middle" fill={palette.redStroke} fontSize="8.5" fontWeight="700">Opening</text>
        {/* Radial shadow lines from column centre (505, 108) to opening corners */}
        <line x1="505" y1="108" x2="598" y2="84" stroke={palette.redStroke} strokeWidth="1.2" strokeDasharray="3 2" />
        <line x1="505" y1="108" x2="598" y2="120" stroke={palette.redStroke} strokeWidth="1.2" strokeDasharray="3 2" />
        {/* Highlighted ineffective segment on right edge of u1 (x=580) */}
        <line x1="580" y1="88" x2="580" y2="118" stroke={palette.redStroke} strokeWidth="4" />
        <text x="505" y="42" textAnchor="middle" fill={palette.blueStroke} fontSize="9.5" fontFamily="monospace">u1 (1.5d from col face)</text>
        <text x="515" y="190" textAnchor="middle" fill={palette.redStroke} fontSize="9.5">紅段為開孔射線遮蔽無效周長 (扣除 u_ded)</text>
      </svg>
    );
  }

  if (id === 'column-interaction') {
    return (
      <svg
        viewBox="0 0 680 230"
        className={commonClass}
        style={{ background: palette.bg, borderColor: palette.border }}
        role="img"
        aria-label="Column N-M interaction diagram with balanced point and second-order slender moment trajectory"
        data-testid="textbook-diagram-column-interaction"
      >
        <text x="340" y="20" textAnchor="middle" fill={palette.navy} fontSize="11.5" fontWeight="700">
          鋼筋混凝土柱軸力—彎矩（N–M）承載力包絡與長細柱二階路徑 (Cl. 6.2.1)
        </text>
        {/* Axes */}
        <line x1="110" y1="36" x2="110" y2="196" stroke={palette.ink} strokeWidth="1.6" />
        <line x1="110" y1="196" x2="420" y2="196" stroke={palette.ink} strokeWidth="1.6" />
        <text x="98" y="42" textAnchor="end" fill={palette.ink} fontSize="10.5" fontWeight="700">N (kN)</text>
        <text x="424" y="200" fill={palette.ink} fontSize="10.5" fontWeight="700">M (kNm)</text>

        {/* N-M Curve */}
        <path
          d="M 110 48 L 190 48 C 285 52, 360 88, 362 126 C 362 162, 275 186, 210 196"
          fill={palette.blueFill}
          fillOpacity="0.45"
          stroke={palette.blueStroke}
          strokeWidth="2.4"
        />
        {/* Balanced point */}
        <circle cx="361" cy="126" r="5" fill={palette.amberStroke} />
        <line x1="110" y1="126" x2="361" y2="126" stroke={palette.amberStroke} strokeDasharray="4 3" strokeWidth="1.2" />
        <text x="372" y="130" fill={palette.amberStroke} fontSize="10" fontWeight="700">平衡點 Balanced (Mb, Nb)</text>

        {/* Compression-controlled / Tension-controlled labels */}
        <text x="195" y="76" fill={palette.navy} fontSize="9.5" fontWeight="700">大軸壓／混凝土壓控區</text>
        <text x="200" y="166" fill={palette.greenStroke} fontSize="9.5" fontWeight="700">受拉鋼筋先屈服區</text>

        {/* Slender column trajectory M1 -> M1 + Madd */}
        <line x1="110" y1="196" x2="225" y2="96" stroke={palette.greenStroke} strokeWidth="2" />
        <circle cx="225" cy="96" r="4.5" fill={palette.greenStroke} />
        <line x1="225" y1="96" x2="305" y2="96" stroke={palette.redStroke} strokeWidth="2.2" />
        <polygon points="310,96 300,91 300,101" fill={palette.redStroke} />
        <circle cx="310" cy="96" r="4.5" fill={palette.redStroke} />
        <text x="268" y="88" textAnchor="middle" fill={palette.redStroke} fontSize="9.5" fontWeight="700">+Madd (長細二階)</text>

        {/* Legend box right side */}
        <rect x="465" y="48" width="195" height="138" rx="6" fill={palette.grid} fillOpacity="0.35" stroke={palette.border} />
        <text x="478" y="70" fill={palette.ink} fontSize="10.5" fontWeight="700">關鍵判定準則：</text>
        <text x="478" y="92" fill={palette.muted} fontSize="9.5">• 短柱 Short: le/h &lt; 15 (有支撐)</text>
        <text x="478" y="110" fill={palette.muted} fontSize="9.5">• 最小偏心: e_min = min(0.05h, 20)</text>
        <text x="478" y="128" fill={palette.muted} fontSize="9.5">• 雙向彎矩: Eq. 6.53 係數 β</text>
        <text x="478" y="146" fill={palette.muted} fontSize="9.5">• 軸壓比紅線: Ncr ≤ 0.75 (Eq. 9.6)</text>
        <text x="478" y="166" fill={palette.redStroke} fontSize="9.5" fontWeight="700">• 原始 DCR &gt; 1.0000 必判 FAIL</text>
      </svg>
    );
  }

  // prestressed-concept
  return (
    <svg
      viewBox="0 0 680 225"
      className={commonClass}
      style={{ background: palette.bg, borderColor: palette.border }}
      role="img"
      aria-label="Pre-stressed concrete elastic stress superposition and parabolic load balancing"
      data-testid="textbook-diagram-prestressed-concept"
    >
      {/* Left: Stress Superposition */}
      <text x="175" y="20" textAnchor="middle" fill={palette.navy} fontSize="11" fontWeight="700">
        (a) 彈性應力疊加 (P/A ± Pe/Z ± M/Z)
      </text>
      {/* P/A box */}
      <rect x="26" y="48" width="44" height="105" fill={palette.blueFill} stroke={palette.blueStroke} strokeWidth="1.4" />
      <text x="48" y="168" textAnchor="middle" fill={palette.blueStroke} fontSize="9.5" fontFamily="monospace">+P/A</text>
      <text x="82" y="105" textAnchor="middle" fill={palette.ink} fontSize="13" fontWeight="700">+</text>

      {/* Pe/Z bowtie */}
      <line x1="120" y1="48" x2="120" y2="153" stroke={palette.ink} strokeWidth="1" />
      <polygon points="120,48 96,48 120,100" fill={palette.redFill} stroke={palette.redStroke} strokeWidth="1.3" />
      <polygon points="120,100 120,153 152,153" fill={palette.blueFill} stroke={palette.blueStroke} strokeWidth="1.3" />
      <text x="122" y="168" textAnchor="middle" fill={palette.amberStroke} fontSize="9.5" fontFamily="monospace">∓Pe/Z</text>
      <text x="166" y="105" textAnchor="middle" fill={palette.ink} fontSize="13" fontWeight="700">+</text>

      {/* M/Z bowtie */}
      <line x1="208" y1="48" x2="208" y2="153" stroke={palette.ink} strokeWidth="1" />
      <polygon points="208,48 242,48 208,100" fill={palette.blueFill} stroke={palette.blueStroke} strokeWidth="1.3" />
      <polygon points="208,100 208,153 176,153" fill={palette.redFill} stroke={palette.redStroke} strokeWidth="1.3" />
      <text x="208" y="168" textAnchor="middle" fill={palette.ink} fontSize="9.5" fontFamily="monospace">±M/Z</text>
      <text x="258" y="105" textAnchor="middle" fill={palette.ink} fontSize="13" fontWeight="700">=</text>

      {/* Net all-compression trapezoid */}
      <polygon points="274,48 332,48 294,153 274,153" fill={palette.greenFill} stroke={palette.greenStroke} strokeWidth="1.8" />
      <text x="303" y="168" textAnchor="middle" fill={palette.greenStroke} fontSize="9.5" fontWeight="700">全截面受壓</text>
      <text x="175" y="196" textAnchor="middle" fill={palette.muted} fontSize="9">抵消外荷載底緣拉應力，保持無裂縫高剛度 EI</text>

      {/* Right: Parabolic Load Balancing */}
      <text x="515" y="20" textAnchor="middle" fill={palette.navy} fontSize="11" fontWeight="700">
        (b) 拋物線鋼束荷載平衡 (wp = 8Pe/L²)
      </text>
      <rect x="372" y="68" width="286" height="58" fill={palette.blueFill} fillOpacity="0.35" stroke={palette.ink} strokeWidth="1.6" />
      {/* Centroidal axis */}
      <line x1="364" y1="97" x2="664" y2="97" stroke={palette.muted} strokeDasharray="4 3" strokeWidth="1" />
      {/* Parabolic tendon */}
      <path d="M 372 97 Q 515 142 658 97" fill="none" stroke={palette.amberStroke} strokeWidth="2.8" />
      {/* Upward balancing arrows */}
      {[415, 455, 495, 535, 575, 615].map((x) => (
        <g key={x}>
          <line x1={x} y1="158" x2={x} y2="134" stroke={palette.greenStroke} strokeWidth="1.6" />
          <polygon points={`${x},130 ${x - 3.5},138 ${x + 3.5},138`} fill={palette.greenStroke} />
        </g>
      ))}
      {/* Downward gravity arrows */}
      {[415, 465, 515, 565, 615].map((x) => (
        <g key={`d${x}`}>
          <line x1={x} y1="36" x2={x} y2="60" stroke={palette.redStroke} strokeWidth="1.5" />
          <polygon points={`${x},64 ${x - 3.5},56 ${x + 3.5},56`} fill={palette.redStroke} />
        </g>
      ))}
      <text x="515" y="176" textAnchor="middle" fill={palette.greenStroke} fontSize="10" fontWeight="700" fontFamily="monospace">
        等效向上平衡均布荷載 wp = 8Pe / L²
      </text>
      <text x="515" y="196" textAnchor="middle" fill={palette.muted} fontSize="9">
        跨中下垂偏心距 e 產生向上反拱，抵消恆載自重撓度
      </text>
    </svg>
  );
}
