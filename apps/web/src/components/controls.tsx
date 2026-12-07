import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent as RKeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { isoWeekday } from '@marra/shared';
import { backButton, haptic } from '../telegram';
import { MONTH_NAMES, weekdayShort } from './ui';
import './controls.css';

/**
 * O'zimizning boshqaruvlar: brauzerning tayyor (bezaksiz) elementlari o'rniga.
 * Pastdan chiqadigan oyna, tasdiqlash, ochiluvchi ro'yxat, kalendar, soat va surgich.
 */

// ── Pastdan chiqadigan oyna ──

let zTop = 60;

export function Sheet({ onClose, label, children, className, wide }: { onClose: () => void; label: string; children: ReactNode; className?: string; wide?: boolean }) {
  const [z] = useState(() => (zTop += 2));
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    panel.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // faqat eng ustidagi oyna yopiladi
      const tops = [...document.querySelectorAll<HTMLElement>('.sh-panel')];
      if (tops[tops.length - 1] !== panel.current) return;
      e.preventDefault();
      e.stopPropagation();
      close.current();
    };
    window.addEventListener('keydown', onKey, true);
    // Telegram «Orqaga» — avval oynani yopadi (sahifa orqaga ketmaydi)
    const offBack = backButton(() => close.current(), 'overlay');
    const html = document.documentElement;
    const lock = html.style.overflow;
    html.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey, true);
      offBack();
      html.style.overflow = lock;
      zTop -= 2;
      prev?.focus?.({ preventScroll: true });
    };
  }, []);
  return createPortal(
    <>
      <div className="sh-dim" style={{ zIndex: z }} onClick={() => close.current()} />
      <div ref={panel} tabIndex={-1} className={`sh-panel${wide ? ' wide' : ''}${className ? ` ${className}` : ''}`} style={{ zIndex: z + 1 }} role="dialog" aria-modal="true" aria-label={label}>
        <span className="sh-grab" aria-hidden />
        {children}
      </div>
    </>,
    document.body,
  );
}

export function ConfirmSheet({ title, text, confirm, cancel = 'Bekor qilish', danger, busy, onConfirm, onClose, children }: { title: string; text?: ReactNode; confirm: string; cancel?: string; danger?: boolean; busy?: boolean; onConfirm: () => void; onClose: () => void; children?: ReactNode }) {
  return (
    <Sheet onClose={onClose} label={title}>
      <div className="title">{title}</div>
      {text && <div className="mut sh-text">{text}</div>}
      {children}
      <button className={`btn btn-block ${danger ? 'btn-danger' : 'btn-primary'}`} disabled={busy} onClick={onConfirm}>{confirm}</button>
      <button className="btn btn-outline btn-block" onClick={onClose}>{cancel}</button>
    </Sheet>
  );
}

// ── Ochiluvchi ro'yxat (native <select> o'rniga) ──

export interface PopOption {
  value: string;
  label: string;
  hint?: string;
}

export function PopSelect({ value, options, onChange, placeholder = 'Tanlang', ariaLabel, className, clearable }: { value: string | null; options: PopOption[]; onChange: (v: string | null) => void; placeholder?: string; ariaLabel: string; className?: string; clearable?: boolean }) {
  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(false);
  const [active, setActive] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const id = useId();
  const cur = options.find((o) => o.value === value) ?? null;

  const show = () => {
    const r = btn.current?.getBoundingClientRect();
    const need = Math.min(300, options.length * 52 + (clearable ? 52 : 0) + 12);
    setUp(!!r && window.innerHeight - r.bottom < need + 16 && r.top > window.innerHeight - r.bottom);
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
    haptic('select');
  };
  const pick = (v: string | null) => {
    onChange(v);
    setOpen(false);
    haptic('select');
    btn.current?.focus();
  };
  useEffect(() => {
    if (!open) return;
    const out = (e: PointerEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('pointerdown', out);
    return () => document.removeEventListener('pointerdown', out);
  }, [open]);
  useLayoutEffect(() => {
    if (open) list.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  const onKey = (e: RKeyboardEvent) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        show();
      }
      return;
    }
    e.stopPropagation();
    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(options.length - 1, a + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (options[active]) pick(options[active].value);
    } else if (e.key === 'Tab') setOpen(false);
  };

  return (
    <div ref={wrap} className={`ps${open ? ' open' : ''}${className ? ` ${className}` : ''}`} onKeyDown={onKey}>
      <button ref={btn} type="button" className={`ps-btn${cur ? ' set' : ''}`} aria-haspopup="listbox" aria-expanded={open} aria-controls={id} aria-label={ariaLabel} onClick={() => (open ? setOpen(false) : show())}>
        <span className="ps-v">{cur ? cur.label : placeholder}</span>
        <span className="ps-caret" aria-hidden />
      </button>
      {open && (
        <div ref={list} id={id} className={`ps-pop${up ? ' up' : ''}`} role="listbox" aria-label={ariaLabel}>
          {options.map((o, i) => (
            <button key={o.value} type="button" data-i={i} role="option" aria-selected={o.value === value} className={`ps-opt${o.value === value ? ' on' : ''}${i === active ? ' act' : ''}`} onPointerEnter={() => setActive(i)} onClick={() => pick(o.value)}>
              <b>{o.label}</b>
              {o.hint && <span>{o.hint}</span>}
            </button>
          ))}
          {clearable && value !== null && (
            <button type="button" className="ps-opt ps-clear" onClick={() => pick(null)}>
              <span>Tozalash</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ── Kalendar ──

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
export const fmtFullDate = (d: string) => `${Number(d.slice(8, 10))}-${MONTH_NAMES[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`;

export function Calendar({ value, onChange, marks, min, max }: { value: string | null; onChange: (d: string) => void; marks: Map<string, string>; min: string; max: string }) {
  const [month, setMonth] = useState((value ?? min).slice(0, 7));
  const [y, m] = month.split('-').map(Number);
  const first = `${month}-01`;
  const daysIn = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = isoWeekday(first) - 1;
  const canShift = (dlt: number) => {
    const nm = new Date(Date.UTC(y, m - 1 + dlt, 1)).toISOString().slice(0, 7);
    return nm >= min.slice(0, 7) && nm <= max.slice(0, 7) ? nm : null;
  };
  const shift = (dlt: number) => {
    const nm = canShift(dlt);
    if (nm) (setMonth(nm), haptic('select'));
  };
  // shu oydagi rasmiy sanalar ro'yxati
  const monthMarks = [...marks.entries()].filter(([d]) => d.startsWith(month)).sort();
  return (
    <div className="cal">
      <div className="cal-m">
        <button type="button" className="cal-nav" disabled={!canShift(-1)} onClick={() => shift(-1)} aria-label="Oldingi oy"><span className="chev l" aria-hidden /></button>
        <b>{cap(MONTH_NAMES[m - 1])} {y}</b>
        <button type="button" className="cal-nav" disabled={!canShift(1)} onClick={() => shift(1)} aria-label="Keyingi oy"><span className="chev r" aria-hidden /></button>
      </div>
      <div className="cal-g" role="grid" aria-label={`${cap(MONTH_NAMES[m - 1])} ${y}`}>
        {[1, 2, 3, 4, 5, 6, 7].map((w) => <span key={w} className="w">{weekdayShort(w)}</span>)}
        {Array.from({ length: lead }, (_, i) => <span key={`e${i}`} />)}
        {Array.from({ length: daysIn }, (_, i) => {
          const day = `${month}-${String(i + 1).padStart(2, '0')}`;
          const off = day < min || day > max;
          const mk = marks.get(day);
          return (
            <button type="button" key={day} disabled={off} className={`${day === value ? 'sel' : ''}${mk ? ' mark' : ''}`} onClick={() => (haptic('select'), onChange(day))} title={mk} aria-label={`${fmtFullDate(day)}${mk ? ` — ${mk}` : ''}`} aria-pressed={day === value}>
              {i + 1}
            </button>
          );
        })}
      </div>
      {monthMarks.length > 0 && (
        <div className="cal-notes">
          {monthMarks.map(([d, note]) => (
            <button type="button" key={d} className={`cal-note${d === value ? ' on' : ''}`} disabled={d < min || d > max} onClick={() => (haptic('select'), onChange(d))}>
              <span className="cal-dot" aria-hidden />
              <b>{Number(d.slice(8, 10))}-{MONTH_NAMES[Number(d.slice(5, 7)) - 1]}</b>
              <span>{note}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Sana maydoni: bosilganda kalendar oynasi (rasmiy sanalar belgilangan). */
export function DateField({ value, onChange, marks, min, max, label }: { value: string; onChange: (d: string) => void; marks: Map<string, string>; min: string; max: string; label: string }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  return (
    <>
      <button type="button" className="field" onClick={() => (setDraft(value), setOpen(true), haptic('select'))} aria-label={`${label}: ${fmtFullDate(value)}`}>
        <span className="field-l">{label}</span>
        <span className="field-v">{fmtFullDate(value)}{marks.has(value) && <span className="pill accent">rasmiy</span>}</span>
      </button>
      {open && (
        <Sheet onClose={() => setOpen(false)} label={label}>
          <div className="title">{label}</div>
          <Calendar value={draft} onChange={setDraft} marks={marks} min={min} max={max} />
          {marks.size > 0 && <div className="small mut">Rangli kunlar — rasmiy imtihon sanalari.</div>}
          <button className="btn btn-ink btn-block" onClick={() => (onChange(draft), setOpen(false))}>{fmtFullDate(draft)} — tanlash</button>
        </Sheet>
      )}
    </>
  );
}

// ── Soat ──

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = ['00', '15', '30', '45'];

/** Soat tanlash: soatlar to'ri + daqiqa segmenti. */
export function TimePicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [h, mRaw] = value.split(':');
  const m = MINUTES.includes(mRaw) ? mRaw : null;
  return (
    <div className="tp">
      <div className="tp-big" aria-live="polite">{h}<span>:</span>{mRaw}</div>
      <div className="tp-l small mut">Soat</div>
      <div className="tp-h" role="radiogroup" aria-label="Soat">
        {HOURS.map((x) => (
          <button type="button" key={x} role="radio" aria-checked={x === h} className={x === h ? 'on' : ''} onClick={() => (haptic('select'), onChange(`${x}:${mRaw}`))}>{x}</button>
        ))}
      </div>
      <div className="tp-l small mut">Daqiqa</div>
      <div className="seg-ctl" role="radiogroup" aria-label="Daqiqa">
        {MINUTES.map((x) => (
          <button type="button" key={x} role="radio" aria-checked={x === m} className={x === m ? 'on' : ''} onClick={() => (haptic('select'), onChange(`${h}:${x}`))}>:{x}</button>
        ))}
      </div>
    </div>
  );
}

export function TimeField({ value, onChange, label, sub }: { value: string; onChange: (v: string) => void; label: string; sub?: string }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  return (
    <>
      <button type="button" className="field" onClick={() => (setDraft(value), setOpen(true), haptic('select'))} aria-label={`${label}: ${value}`}>
        <span className="field-l">{label}{sub && <small>{sub}</small>}</span>
        <span className="field-v big">{value}</span>
      </button>
      {open && (
        <Sheet onClose={() => setOpen(false)} label={label}>
          <div className="title">{label}</div>
          <TimePicker value={draft} onChange={setDraft} />
          <button className="btn btn-ink btn-block" onClick={() => (onChange(draft), setOpen(false))}>{draft} — saqlash</button>
        </Sheet>
      )}
    </>
  );
}

// ── Surgich (native range o'rniga) ──

export function Slider({ value, min, max, step, onChange, ariaLabel }: { value: number; min: number; max: number; step: number; onChange: (v: number) => void; ariaLabel: string }) {
  const track = useRef<HTMLDivElement>(null);
  const last = useRef(value);
  const clamp = useCallback((v: number) => Math.min(max, Math.max(min, Math.round((v - min) / step) * step + min)), [min, max, step]);
  const set = (v: number) => {
    const c = clamp(v);
    if (c !== last.current) {
      last.current = c;
      haptic('select');
      onChange(c);
    }
  };
  last.current = value;
  const fromX = (x: number) => {
    const r = track.current!.getBoundingClientRect();
    return min + ((x - r.left) / r.width) * (max - min);
  };
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div
      ref={track}
      className="sl"
      role="slider"
      tabIndex={0}
      aria-label={ariaLabel}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      onPointerDown={(e) => {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        set(fromX(e.clientX));
      }}
      onPointerMove={(e) => e.buttons && set(fromX(e.clientX))}
      onKeyDown={(e) => {
        const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? step : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -step : e.key === 'PageUp' ? step * 10 : e.key === 'PageDown' ? -step * 10 : 0;
        if (e.key === 'Home') set(min);
        else if (e.key === 'End') set(max);
        else if (d) set(value + d);
        else return;
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <div className="sl-track"><i style={{ width: `${pct}%` }} /></div>
      <span className="sl-thumb" style={{ left: `${pct}%` }} />
    </div>
  );
}
