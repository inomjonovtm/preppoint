/**
 * Kalkulyatorlarning umumiy boshqaruv elementlari: − / qiymat / + stepper (uslublangan matn maydoni, oraliqqa
 * siqiladi) va kapsula almashtirgich. Boshlang'ich holat doim bir xil — build vaqtidagi renderToString bilan hydrate mos.
 */
import { useState, type KeyboardEvent, type ReactNode } from 'react';
import { clampStep, parseNum } from './calc';
import './tools.css';

export type Lang = 'uz' | 'ru';

const BTN: Record<Lang, { dec: string; inc: string }> = {
  uz: { dec: 'kamaytirish', inc: 'oshirish' },
  ru: { dec: 'уменьшить', inc: 'увеличить' },
};

const Minus = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M5 12h14" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
  </svg>
);
const Plus = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
  </svg>
);

export interface StepperProps {
  /** input id — tashqi <label htmlFor> shu bilan bog'lanadi. */
  id: string;
  /** Tugmalar nomi uchun (masalan «Listening: kamaytirish»). */
  name: string;
  lang: Lang;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  describedBy?: string;
}

export function Stepper({ id, name, lang, value, min, max, step = 1, onChange, describedBy }: StepperProps) {
  // yozilayotgan matn (masalan bo'sh yoki «6.»): fokus chiqqanda qiymatning o'ziga qaytadi
  const [draft, setDraft] = useState<string | null>(null);
  const decimals = step < 1 ? 1 : 0;
  const shown = draft ?? value.toFixed(decimals);
  const set = (v: number) => {
    setDraft(null);
    const next = clampStep(v, min, max, step);
    if (next !== value) onChange(next);
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      set(value + step);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      set(value - step);
    } else if (e.key === 'Enter') setDraft(null);
  };
  const atMin = value <= min;
  const atMax = value >= max;
  return (
    <div className="tc-step">
      <button type="button" className="tc-step-b" aria-label={`${name}: ${BTN[lang].dec}`} aria-controls={id} aria-disabled={atMin} onClick={() => !atMin && set(value - step)}>
        <Minus />
      </button>
      <input
        id={id}
        className="tc-step-in"
        type="text"
        inputMode={decimals ? 'decimal' : 'numeric'}
        autoComplete="off"
        spellCheck={false}
        maxLength={4}
        role="spinbutton"
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-describedby={describedBy}
        value={shown}
        onChange={(e) => {
          const raw = e.target.value;
          if (!/^[0-9.,]*$/.test(raw)) return;
          setDraft(raw);
          const n = parseNum(raw);
          if (n !== null) {
            const next = clampStep(n, min, max, step);
            if (next !== value) onChange(next);
          }
        }}
        onBlur={() => setDraft(null)}
        onKeyDown={onKey}
      />
      <button type="button" className="tc-step-b" aria-label={`${name}: ${BTN[lang].inc}`} aria-controls={id} aria-disabled={atMax} onClick={() => !atMax && set(value + step)}>
        <Plus />
      </button>
    </div>
  );
}

export function Seg<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { v: T; t: ReactNode }[]; onChange: (v: T) => void }) {
  return (
    <div className="tc-seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.v} type="button" aria-pressed={o.v === value} onClick={() => onChange(o.v)}>
          {o.t}
        </button>
      ))}
    </div>
  );
}
