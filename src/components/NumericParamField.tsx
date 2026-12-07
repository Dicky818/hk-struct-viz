import { useEffect, useState } from 'react';

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export interface NumericParamFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  integerOnly?: boolean;
  onChange: (v: number) => void;
}

/**
 * Dual Slider + Direct Numeric Input (rounded up to 2 decimal places).
 * Supports typing intermediate values smoothly and clamps on blur / Enter.
 */
export function NumericParamField({
  label,
  value,
  min,
  max,
  step,
  unit = '',
  integerOnly = false,
  onChange,
}: NumericParamFieldProps) {
  const formatVal = (v: number) => (integerOnly ? String(Math.round(v)) : v.toFixed(2));
  const [draft, setDraft] = useState<string>(formatVal(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(formatVal(value));
    }
  }, [value, focused, integerOnly]);

  const commitDraft = (raw: string) => {
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) {
      setDraft(formatVal(value));
      return;
    }
    const clamped = Math.min(max, Math.max(min, parsed));
    const rounded = integerOnly ? Math.round(clamped) : round2(clamped);
    onChange(rounded);
    setDraft(formatVal(rounded));
  };

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="text-slate-300 truncate">{label}</span>
        <div className="flex items-center gap-1 shrink-0">
          <input
            type="text"
            inputMode="decimal"
            value={draft}
            onFocus={(e) => {
              setFocused(true);
              e.currentTarget.select();
            }}
            onChange={(e) => {
              const txt = e.target.value;
              setDraft(txt);
              if (
                /^-?\d*\.?\d{0,2}$/.test(txt) &&
                txt !== '' &&
                txt !== '-' &&
                txt !== '.' &&
                !txt.endsWith('.')
              ) {
                const parsed = Number(txt);
                if (Number.isFinite(parsed) && parsed >= min && parsed <= max) {
                  onChange(integerOnly ? Math.round(parsed) : round2(parsed));
                }
              }
            }}
            onBlur={() => {
              setFocused(false);
              commitDraft(draft);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                commitDraft(draft);
                e.currentTarget.blur();
              }
            }}
            aria-label={label}
            className="w-[74px] rounded bg-slate-950 border border-slate-700 px-1.5 py-0.5 text-right font-mono text-xs font-semibold text-sky-300 focus:border-sky-400 focus:outline-none"
          />
          {unit && <span className="text-[10px] font-mono text-slate-400 min-w-[26px]">{unit}</span>}
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, value))}
        onChange={(e) => {
          const v = Number(e.target.value);
          onChange(integerOnly ? Math.round(v) : round2(v));
        }}
        className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-sky-500"
      />
    </div>
  );
}
