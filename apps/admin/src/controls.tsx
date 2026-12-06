import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent as RKeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/**
 * PrepPoint admin boshqaruvlari — brauzerning tayyor elementlari o'rniga (select, radio, checkbox, sana, fayl).
 * Hammasi klaviatura bilan ishlaydi va aria rollariga ega. Soya va gradient yo'q.
 */

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

// ───────────── Kichik belgilar (funksional, dekorativ emas) ─────────────
export const Chevron = ({ dir = 'down' }: { dir?: 'down' | 'up' | 'left' | 'right' }) => (
  <svg className="ico" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" style={{ transform: { down: '', up: 'rotate(180deg)', left: 'rotate(90deg)', right: 'rotate(-90deg)' }[dir] }}>
    <path d="M3.5 6l4.5 4.5L12.5 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
export const Check = ({ size = 14 }: { size?: number }) => (
  <svg className="ico" viewBox="0 0 16 16" width={size} height={size} aria-hidden="true">
    <path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
export const Cross = ({ size = 12 }: { size?: number }) => (
  <svg className="ico" viewBox="0 0 16 16" width={size} height={size} aria-hidden="true">
    <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

// ───────────── Popover (portal, ekranga moslashadi) ─────────────
interface PopPos { top: number; left: number; width: number; maxH: number; up: boolean }

export function Popover({ anchor, open, onClose, children, width = 'anchor', minWidth = 200, className, role, id, labelledBy }: {
  anchor: HTMLElement | null;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  width?: number | 'anchor';
  minWidth?: number;
  className?: string;
  role?: string;
  id?: string;
  labelledBy?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<PopPos | null>(null);
  const place = useCallback(() => {
    if (!anchor) return;
    const r = anchor.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const w = Math.min(vw - 16, Math.max(minWidth, width === 'anchor' ? r.width : width));
    const h = ref.current?.scrollHeight ?? 320;
    const below = vh - r.bottom - 12;
    const above = r.top - 12;
    const up = below < Math.min(h, 280) && above > below;
    const maxH = Math.max(160, Math.min(420, up ? above : below));
    const left = Math.min(Math.max(8, r.left), vw - w - 8);
    setPos({ top: up ? r.top - 6 : r.bottom + 6, left, width: w, maxH, up });
  }, [anchor, width, minWidth]);
  useLayoutEffect(() => {
    if (open) place();
    else setPos(null);
  }, [open, place]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (ref.current?.contains(t) || anchor?.contains(t)) return;
      onClose();
    };
    const onMove = (e: Event) => {
      if (e.target instanceof Node && ref.current?.contains(e.target)) return;
      place();
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', onMove, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', onMove, true);
    };
  }, [open, anchor, onClose, place]);
  if (!open) return null;
  return createPortal(
    <div
      ref={ref}
      id={id}
      role={role}
      aria-labelledby={labelledBy}
      className={cx('pop', pos?.up && 'pop-up', className)}
      style={pos ? { top: pos.up ? undefined : pos.top, bottom: pos.up ? window.innerHeight - pos.top : undefined, left: pos.left, width: pos.width, maxHeight: pos.maxH } : { visibility: 'hidden', top: 0, left: 0 }}
    >
      {children}
    </div>,
    document.body,
  );
}

// ───────────── Select ─────────────
export interface Opt<V extends string = string> {
  value: V;
  label: ReactNode;
  /** Qidiruv va harf bilan sakrash uchun matn (label matn bo'lmasa). */
  text?: string;
  hint?: ReactNode;
  /** Chapdagi rangli nuqta (imtihon rangi va h.k.). */
  dot?: string;
  disabled?: boolean;
}

const optText = (o: Opt) => o.text ?? (typeof o.label === 'string' ? o.label : o.value);

export function Select<V extends string>({ value, onChange, options, placeholder = 'Tanlang', searchable, disabled, className, size, id, invalid, popWidth, ...aria }: {
  value: V | '' | null | undefined;
  onChange: (v: V) => void;
  options: Opt<V>[];
  placeholder?: string;
  /** Qidiruv maydoni; berilmasa — 8 tadan ko'p variantda avtomatik. */
  searchable?: boolean;
  disabled?: boolean;
  className?: string;
  size?: 'sm' | 'md';
  id?: string;
  invalid?: boolean;
  popWidth?: number;
  'aria-label'?: string;
  'aria-labelledby'?: string;
}) {
  const uid = useId();
  const listId = `${uid}-list`;
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const typed = useRef({ s: '', t: 0 });
  const canSearch = searchable ?? options.length > 8;
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? options.filter((o) => optText(o).toLowerCase().includes(s)) : options;
  }, [q, options]);
  const cur = options.find((o) => o.value === value);

  const openList = () => {
    if (disabled) return;
    setQ('');
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  };
  const close = useCallback((focus = true) => {
    setOpen(false);
    if (focus) btn.current?.focus();
  }, []);
  const pick = (o: Opt<V> | undefined) => {
    if (!o || o.disabled) return;
    onChange(o.value);
    close();
  };
  useEffect(() => {
    if (!open) return;
    requestAnimationFrame(() => (canSearch ? search.current : list.current)?.focus());
  }, [open, canSearch]);
  useEffect(() => {
    if (open) document.getElementById(`${uid}-o${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [active, open, uid]);
  useEffect(() => setActive(0), [q]);

  const move = (d: number) => {
    if (!shown.length) return;
    let i = active;
    for (let k = 0; k < shown.length; k++) {
      i = (i + d + shown.length) % shown.length;
      if (!shown[i].disabled) break;
    }
    setActive(i);
  };
  const onListKey = (e: RKeyboardEvent) => {
    if (e.key === 'ArrowDown') (e.preventDefault(), move(1));
    else if (e.key === 'ArrowUp') (e.preventDefault(), move(-1));
    else if (e.key === 'Home') (e.preventDefault(), setActive(0));
    else if (e.key === 'End') (e.preventDefault(), setActive(shown.length - 1));
    else if (e.key === 'Enter' || (e.key === ' ' && !canSearch)) (e.preventDefault(), pick(shown[active]));
    else if (e.key === 'Escape') (e.preventDefault(), e.stopPropagation(), close());
    else if (e.key === 'Tab') close(false);
    else if (!canSearch && e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
      const now = Date.now();
      typed.current.s = (now - typed.current.t < 600 ? typed.current.s : '') + e.key.toLowerCase();
      typed.current.t = now;
      const i = shown.findIndex((o) => optText(o).toLowerCase().startsWith(typed.current.s));
      if (i >= 0) setActive(i);
    }
  };
  const onBtnKey = (e: RKeyboardEvent) => {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) (e.preventDefault(), openList());
  };

  return (
    <>
      <button
        ref={btn}
        id={id}
        type="button"
        className={cx('sel', size === 'sm' && 'sel-sm', !cur && 'sel-empty', invalid && 'is-invalid', className)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        disabled={disabled}
        onClick={() => (open ? close() : openList())}
        onKeyDown={onBtnKey}
        {...aria}
      >
        {cur?.dot && <i className="dot" style={{ background: cur.dot }} />}
        <span className="sel-v">{cur ? cur.label : placeholder}</span>
        <Chevron dir={open ? 'up' : 'down'} />
      </button>
      <Popover anchor={btn.current} open={open} onClose={() => close(false)} width={popWidth ?? 'anchor'} className="pop-list">
        {canSearch && (
          <div className="pop-search">
            <input
              ref={search}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={onListKey}
              placeholder="Qidirish…"
              aria-label="Qidirish"
              aria-controls={listId}
              aria-activedescendant={shown[active] ? `${uid}-o${active}` : undefined}
            />
          </div>
        )}
        <div ref={list} id={listId} role="listbox" tabIndex={-1} className="pop-opts" aria-activedescendant={shown[active] ? `${uid}-o${active}` : undefined} onKeyDown={onListKey}>
          {shown.length === 0 && <div className="pop-none">Hech narsa topilmadi</div>}
          {shown.map((o, i) => (
            <div
              key={o.value}
              id={`${uid}-o${i}`}
              role="option"
              aria-selected={o.value === value}
              aria-disabled={o.disabled || undefined}
              className={cx('pop-opt', i === active && 'is-active', o.value === value && 'is-on', o.disabled && 'is-disabled')}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(o)}
            >
              {o.dot && <i className="dot" style={{ background: o.dot }} />}
              <span className="pop-opt-l">
                {o.label}
                {o.hint && <small>{o.hint}</small>}
              </span>
              {o.value === value && <Check />}
            </div>
          ))}
        </div>
      </Popover>
    </>
  );
}

// ───────────── Segmented (radio guruh) ─────────────
export function Segmented<V extends string>({ value, onChange, options, variant = 'track', cols, size, className, disabled, ...aria }: {
  value: V | null | undefined;
  onChange: (v: V) => void;
  options: { value: V; label: ReactNode; tone?: 'sat' | 'ielts' | 'milliy' | 'cefr' | 'lime' | 'ink' }[];
  /** track — kulrang yo'lak ichida oq tanlov; grid — oq kataklar, tanlangani qora. */
  variant?: 'track' | 'grid';
  cols?: number;
  size?: 'sm' | 'md';
  className?: string;
  disabled?: boolean;
  'aria-label'?: string;
  'aria-labelledby'?: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const idx = options.findIndex((o) => o.value === value);
  const onKey = (e: RKeyboardEvent, i: number) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (i + d + options.length) % options.length;
    onChange(options[n].value);
    refs.current[n]?.focus();
  };
  return (
    <div role="radiogroup" className={cx('seg', `seg-${variant}`, size === 'sm' && 'seg-sm', className)} style={cols ? { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` } : undefined} {...aria}>
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            ref={(el) => (refs.current[i] = el)}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={disabled}
            tabIndex={on || (idx < 0 && i === 0) ? 0 : -1}
            className={cx('seg-b', on && 'is-on', on && o.tone && `tone-${o.tone}`)}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => onKey(e, i)}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

// ───────────── Toggle, Checkbox, Radio ─────────────
export function Toggle({ checked, onChange, label, hint, disabled, className }: { checked: boolean; onChange: (v: boolean) => void; label?: ReactNode; hint?: ReactNode; disabled?: boolean; className?: string }) {
  const id = useId();
  return (
    <div className={cx('tgl-row', className)}>
      <button type="button" role="switch" aria-checked={checked} aria-labelledby={label ? `${id}-l` : undefined} disabled={disabled} className={cx('tgl', checked && 'is-on')} onClick={() => onChange(!checked)}>
        <i />
      </button>
      {label && (
        <span className="tgl-l" id={`${id}-l`} onClick={() => !disabled && onChange(!checked)}>
          {label}
          {hint && <small>{hint}</small>}
        </span>
      )}
    </div>
  );
}

export function Checkbox({ checked, onChange, label, disabled, className }: { checked: boolean; onChange: (v: boolean) => void; label?: ReactNode; disabled?: boolean; className?: string }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} disabled={disabled} className={cx('chk', checked && 'is-on', className)} onClick={() => onChange(!checked)}>
      <span className="chk-box">{checked && <Check size={12} />}</span>
      {label && <span className="chk-l">{label}</span>}
    </button>
  );
}

export function RadioGroup<V extends string>({ value, onChange, options, className, ...aria }: {
  value: V | null | undefined;
  onChange: (v: V) => void;
  options: { value: V; label: ReactNode; hint?: ReactNode }[];
  className?: string;
  'aria-label'?: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const idx = options.findIndex((o) => o.value === value);
  return (
    <div role="radiogroup" className={cx('radios', className)} {...aria}>
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            ref={(el) => (refs.current[i] = el)}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on || (idx < 0 && i === 0) ? 0 : -1}
            className={cx('radio', on && 'is-on')}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => {
              const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
              if (!d) return;
              e.preventDefault();
              const n = (i + d + options.length) % options.length;
              onChange(options[n].value);
              refs.current[n]?.focus();
            }}
          >
            <span className="radio-c" />
            <span className="radio-l">
              {o.label}
              {o.hint && <small>{o.hint}</small>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// ───────────── Stepper (son) ─────────────
export function Stepper({ value, onChange, min = 0, max = 999, step = 1, suffix, size, disabled, ...aria }: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: ReactNode;
  size?: 'sm' | 'md';
  disabled?: boolean;
  'aria-label'?: string;
}) {
  const [txt, setTxt] = useState(String(value));
  useEffect(() => setTxt(String(value)), [value]);
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  const commit = (s: string) => {
    const n = Number(s.replace(',', '.'));
    if (s.trim() === '' || !Number.isFinite(n)) return setTxt(String(value));
    const v = clamp(Math.round(n / step) * step);
    setTxt(String(v));
    if (v !== value) onChange(v);
  };
  return (
    <div className={cx('stp', size === 'sm' && 'stp-sm')}>
      <button type="button" className="stp-b" aria-label="Kamaytirish" disabled={disabled || value <= min} onClick={() => onChange(clamp(value - step))}>
        −
      </button>
      <input
        role="spinbutton"
        inputMode="numeric"
        aria-valuenow={value}
        aria-valuemin={min}
        aria-valuemax={max}
        disabled={disabled}
        value={txt}
        style={{ width: `${Math.max(2, txt.length) + 1.2}ch` }}
        onChange={(e) => setTxt(e.target.value.replace(/[^\d.,-]/g, ''))}
        onBlur={(e) => commit(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp') (e.preventDefault(), onChange(clamp(value + step)));
          else if (e.key === 'ArrowDown') (e.preventDefault(), onChange(clamp(value - step)));
          else if (e.key === 'Enter') commit((e.target as HTMLInputElement).value);
        }}
        {...aria}
      />
      <button type="button" className="stp-b" aria-label="Oshirish" disabled={disabled || value >= max} onClick={() => onChange(clamp(value + step))}>
        +
      </button>
      {suffix && <span className="stp-s">{suffix}</span>}
    </div>
  );
}

// ───────────── Sana va oy ─────────────
export const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const WEEK = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'];
const pad = (n: number) => String(n).padStart(2, '0');
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseYmd = (s: string | null | undefined) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s ?? '');
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
};
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
export const fmtYmd = (s: string | null | undefined) => {
  const d = parseYmd(s);
  return d ? `${d.getDate()}-${MONTHS[d.getMonth()]}, ${d.getFullYear()}` : '';
};

export function DatePicker({ value, onChange, placeholder = 'Sanani tanlang', clearable, disabled, className, ...aria }: {
  value: string | null | undefined;
  onChange: (v: string) => void;
  placeholder?: string;
  clearable?: boolean;
  disabled?: boolean;
  className?: string;
  'aria-label'?: string;
}) {
  const uid = useId();
  const btn = useRef<HTMLButtonElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const sel = parseYmd(value);
  const [focus, setFocus] = useState<Date>(sel ?? new Date());
  const today = ymd(new Date());
  const view = new Date(focus.getFullYear(), focus.getMonth(), 1);
  const lead = (view.getDay() + 6) % 7;
  const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => new Date(view.getFullYear(), view.getMonth(), i + 1))];
  while (cells.length % 7) cells.push(null);

  const show = () => {
    if (disabled) return;
    setFocus(sel ?? new Date());
    setOpen(true);
  };
  const close = (f = true) => {
    setOpen(false);
    if (f) btn.current?.focus();
  };
  useEffect(() => {
    if (open) requestAnimationFrame(() => grid.current?.querySelector<HTMLButtonElement>('[data-focus="1"]')?.focus());
  }, [open, focus]);
  const shift = (days: number, months = 0) => setFocus((f) => new Date(f.getFullYear(), f.getMonth() + months, f.getDate() + days));
  const onKey = (e: RKeyboardEvent) => {
    const map: Record<string, () => void> = {
      ArrowLeft: () => shift(-1),
      ArrowRight: () => shift(1),
      ArrowUp: () => shift(-7),
      ArrowDown: () => shift(7),
      PageUp: () => shift(0, -1),
      PageDown: () => shift(0, 1),
      Home: () => shift(-((focus.getDay() + 6) % 7)),
      End: () => shift(6 - ((focus.getDay() + 6) % 7)),
      Escape: () => close(),
    };
    if (map[e.key]) {
      e.preventDefault();
      e.stopPropagation();
      map[e.key]();
    }
  };
  const pick = (d: Date) => {
    onChange(ymd(d));
    close();
  };
  return (
    <>
      <button ref={btn} type="button" className={cx('sel', !sel && 'sel-empty', className)} aria-haspopup="dialog" aria-expanded={open} disabled={disabled} onClick={() => (open ? close() : show())} {...aria}>
        <span className="sel-v">{sel ? fmtYmd(value) : placeholder}</span>
        <svg className="ico" viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
          <rect x="2" y="3.2" width="12" height="10.6" rx="2.6" fill="none" stroke="currentColor" strokeWidth="1.7" />
          <path d="M2.5 6.8h11M5.4 1.8v2.6M10.6 1.8v2.6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      </button>
      <Popover anchor={btn.current} open={open} onClose={() => close(false)} width={300} minWidth={290} className="pop-cal" role="dialog" labelledBy={`${uid}-h`}>
        <div className="cal-h">
          <button type="button" className="btn-ic" aria-label="Oldingi oy" onClick={() => shift(0, -1)}>
            <Chevron dir="left" />
          </button>
          <b id={`${uid}-h`} aria-live="polite">
            {cap(MONTHS[view.getMonth()])} {view.getFullYear()}
          </b>
          <button type="button" className="btn-ic" aria-label="Keyingi oy" onClick={() => shift(0, 1)}>
            <Chevron dir="right" />
          </button>
        </div>
        <div className="cal-w" aria-hidden="true">
          {WEEK.map((w) => (
            <span key={w}>{w}</span>
          ))}
        </div>
        <div className="cal-g" ref={grid} role="grid" onKeyDown={onKey}>
          {cells.map((d, i) =>
            d ? (
              <button
                key={i}
                type="button"
                role="gridcell"
                aria-selected={ymd(d) === value}
                aria-label={fmtYmd(ymd(d))}
                tabIndex={ymd(d) === ymd(focus) ? 0 : -1}
                data-focus={ymd(d) === ymd(focus) ? '1' : undefined}
                className={cx('cal-d', ymd(d) === value && 'is-on', ymd(d) === today && 'is-today')}
                onClick={() => pick(d)}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), pick(d))}
              >
                {d.getDate()}
              </button>
            ) : (
              <span key={i} />
            ),
          )}
        </div>
        <div className="cal-f">
          <button type="button" className="btn btn-well btn-sm" onClick={() => pick(new Date())}>
            Bugun
          </button>
          {clearable && value && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => (onChange(''), close())}>
              Tozalash
            </button>
          )}
        </div>
      </Popover>
    </>
  );
}

/** Oy tanlash: «YYYY-MM». */
export function MonthPicker({ value, onChange, ...aria }: { value: string; onChange: (v: string) => void; 'aria-label'?: string }) {
  const [y, m] = value.split('-').map(Number);
  const btn = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(y);
  const now = new Date();
  const set = (yy: number, mm: number) => {
    const d = new Date(yy, mm - 1, 1);
    onChange(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`);
  };
  return (
    <div className="mpk" role="group" {...aria}>
      <button type="button" className="btn-ic" aria-label="Oldingi oy" onClick={() => set(y, m - 1)}>
        <Chevron dir="left" />
      </button>
      <button ref={btn} type="button" className="mpk-v" aria-haspopup="dialog" aria-expanded={open} onClick={() => (setYear(y), setOpen(!open))}>
        {cap(MONTHS[m - 1])} {y}
      </button>
      <button type="button" className="btn-ic" aria-label="Keyingi oy" onClick={() => set(y, m + 1)}>
        <Chevron dir="right" />
      </button>
      <Popover anchor={btn.current} open={open} onClose={() => setOpen(false)} width={280} className="pop-cal" role="dialog">
        <div className="cal-h">
          <button type="button" className="btn-ic" aria-label="Oldingi yil" onClick={() => setYear(year - 1)}>
            <Chevron dir="left" />
          </button>
          <b>{year}</b>
          <button type="button" className="btn-ic" aria-label="Keyingi yil" onClick={() => setYear(year + 1)}>
            <Chevron dir="right" />
          </button>
        </div>
        <div className="mpk-g">
          {MONTHS.map((name, i) => (
            <button
              key={name}
              type="button"
              className={cx('cal-d', year === y && i + 1 === m && 'is-on', year === now.getFullYear() && i === now.getMonth() && 'is-today')}
              onClick={() => (set(year, i + 1), setOpen(false), btn.current?.focus())}
            >
              {cap(name).slice(0, 3)}
            </button>
          ))}
        </div>
      </Popover>
    </div>
  );
}

// ───────────── Dropzone (fayl) ─────────────
const matches = (f: File, accept?: string) => {
  if (!accept) return true;
  const name = f.name.toLowerCase();
  return accept.split(',').some((a) => {
    const t = a.trim().toLowerCase();
    if (t.startsWith('.')) return name.endsWith(t);
    if (t.endsWith('/*')) return f.type.startsWith(t.slice(0, -1));
    return f.type === t;
  });
};

/** Faylni sudrab tashlash yoki bosib tanlash. Ichidagi file input ko'rinmaydi (faqat tanlash oynasi uchun). */
export function Dropzone({ accept, multiple, onFiles, onReject, children, className, busy, disabled, label = 'Fayl tanlash', compact }: {
  accept?: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  onReject?: (files: File[]) => void;
  children: ReactNode;
  className?: string;
  busy?: boolean;
  disabled?: boolean;
  label?: string;
  compact?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const depth = useRef(0);
  const take = (list: FileList | null) => {
    const all = Array.from(list ?? []);
    const ok = all.filter((f) => matches(f, accept));
    const bad = all.filter((f) => !matches(f, accept));
    if (bad.length) onReject?.(bad);
    if (ok.length) onFiles(multiple ? ok : ok.slice(0, 1));
  };
  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label={label}
      aria-disabled={disabled || busy || undefined}
      aria-busy={busy || undefined}
      className={cx('drop', compact && 'drop-compact', over && 'is-over', busy && 'is-busy', disabled && 'is-disabled', className)}
      onClick={() => !disabled && !busy && input.current?.click()}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) {
          e.preventDefault();
          if (!disabled && !busy) input.current?.click();
        }
      }}
      onDragEnter={(e) => {
        if (!e.dataTransfer.types.includes('Files')) return;
        e.preventDefault();
        depth.current++;
        setOver(true);
      }}
      onDragOver={(e) => e.dataTransfer.types.includes('Files') && e.preventDefault()}
      onDragLeave={() => {
        depth.current = Math.max(0, depth.current - 1);
        if (!depth.current) setOver(false);
      }}
      onDrop={(e) => {
        if (!e.dataTransfer.files.length) return;
        e.preventDefault();
        e.stopPropagation();
        depth.current = 0;
        setOver(false);
        if (!disabled && !busy) take(e.dataTransfer.files);
      }}
    >
      <input
        ref={input}
        type="file"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        accept={accept}
        multiple={multiple}
        onChange={(e) => {
          take(e.target.files);
          e.target.value = '';
        }}
      />
      {children}
    </div>
  );
}

/** Dasturiy fayl tanlash oynasi (tugma «Rasm» kabi joylardan). */
export function pickFiles(accept: string, multiple = false): Promise<File[]> {
  return new Promise((resolve) => {
    const el = document.createElement('input');
    el.type = 'file';
    el.accept = accept;
    el.multiple = multiple;
    el.className = 'sr-only';
    el.onchange = () => {
      resolve(Array.from(el.files ?? []));
      el.remove();
    };
    document.body.appendChild(el);
    el.click();
    setTimeout(() => el.isConnected && window.addEventListener('focus', () => setTimeout(() => el.isConnected && (resolve([]), el.remove()), 800), { once: true }), 0);
  });
}

// ───────────── Tabs ─────────────
export function Tabs<V extends string>({ value, onChange, items, className, ...aria }: { value: V; onChange: (v: V) => void; items: { value: V; label: ReactNode; count?: number }[]; className?: string; 'aria-label'?: string }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  return (
    <div role="tablist" className={cx('tabs', className)} {...aria}>
      {items.map((t, i) => (
        <button
          key={t.value}
          ref={(el) => (refs.current[i] = el)}
          type="button"
          role="tab"
          aria-selected={t.value === value}
          tabIndex={t.value === value ? 0 : -1}
          className={cx('tab', t.value === value && 'is-on')}
          onClick={() => onChange(t.value)}
          onKeyDown={(e) => {
            const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
            if (!d) return;
            e.preventDefault();
            const n = (i + d + items.length) % items.length;
            onChange(items[n].value);
            refs.current[n]?.focus();
          }}
        >
          {t.label}
          {t.count !== undefined && <span className="tab-n">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

// ───────────── Modal / Sheet ─────────────
const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]):not(.sr-only), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Modal({ open, onClose, title, children, footer, size = 'md', side, className }: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  /** «right» — o'ngdan chiquvchi panel, «left» — chapdan (menyu). */
  side?: 'right' | 'left';
  className?: string;
}) {
  const uid = useId();
  const box = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const t = requestAnimationFrame(() => {
      const el = box.current?.querySelector<HTMLElement>('[data-autofocus]') ?? box.current?.querySelector<HTMLElement>('input:not(.sr-only), textarea') ?? box.current;
      el?.focus();
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) {
        // Ochiq popover bo'lsa — avval u yopiladi.
        if (document.querySelector('.pop')) return;
        e.preventDefault();
        closeRef.current();
      } else if (e.key === 'Tab' && box.current) {
        const f = Array.from(box.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((x) => x.offsetParent !== null);
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) (e.preventDefault(), last.focus());
        else if (!e.shiftKey && document.activeElement === last) (e.preventDefault(), first.focus());
      }
    };
    document.addEventListener('keydown', onKey);
    document.body.classList.add('no-scroll');
    return () => {
      cancelAnimationFrame(t);
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('no-scroll');
      prev?.focus?.();
    };
  }, [open]);
  if (!open) return null;
  return createPortal(
    <div className={cx('modal-back', side && `modal-side-${side}`)} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={box} role="dialog" aria-modal="true" aria-labelledby={title ? `${uid}-t` : undefined} tabIndex={-1} className={cx('modal', `modal-${size}`, side && 'modal-sheet', className)}>
        {title && (
          <header className="modal-h">
            <h2 id={`${uid}-t`}>{title}</h2>
            <button type="button" className="btn-ic" aria-label="Yopish" onClick={onClose}>
              <Cross />
            </button>
          </header>
        )}
        <div className="modal-b">{children}</div>
        {footer && <footer className="modal-f">{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}

// ───────────── Tasdiqlash oynasi (brauzer oynasi o'rniga) ─────────────
interface ConfirmReq { title: string; text?: ReactNode; ok?: string; cancel?: string; danger?: boolean; resolve: (v: boolean) => void }
let pushConfirm: (r: ConfirmReq) => void = (r) => r.resolve(false);
export const confirmDialog = (o: Omit<ConfirmReq, 'resolve'> | string): Promise<boolean> =>
  new Promise((resolve) => pushConfirm({ ...(typeof o === 'string' ? { title: o } : o), resolve }));

export function ConfirmHost() {
  const [req, setReq] = useState<ConfirmReq | null>(null);
  useEffect(() => {
    pushConfirm = (r) => setReq(r);
  }, []);
  const done = (v: boolean) => {
    req?.resolve(v);
    setReq(null);
  };
  return (
    <Modal
      open={!!req}
      onClose={() => done(false)}
      title={req?.title}
      size="sm"
      footer={
        <>
          <button type="button" className="btn btn-well" onClick={() => done(false)}>
            {req?.cancel ?? 'Bekor qilish'}
          </button>
          <button type="button" data-autofocus className={cx('btn', req?.danger ? 'btn-bad' : 'btn-ink')} onClick={() => done(true)}>
            {req?.ok ?? 'Ha'}
          </button>
        </>
      }
    >
      {req?.text && <p className="modal-text">{req.text}</p>}
    </Modal>
  );
}

// ───────────── Audio pleyer (brauzer tugmalarisiz) ─────────────
const mmss = (s: number) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}` : '0:00');
export function AudioPlayer({ src }: { src: string }) {
  const a = useRef<HTMLAudioElement>(null);
  const [play, setPlay] = useState(false);
  const [t, setT] = useState(0);
  const [d, setD] = useState(0);
  const seek = (v: number) => {
    if (a.current && d) a.current.currentTime = Math.min(d, Math.max(0, v));
  };
  return (
    <div className="aud">
      <audio ref={a} src={src} preload="metadata" onTimeUpdate={(e) => setT(e.currentTarget.currentTime)} onLoadedMetadata={(e) => setD(e.currentTarget.duration)} onPlay={() => setPlay(true)} onPause={() => setPlay(false)} onEnded={() => setPlay(false)} />
      <button type="button" className="aud-b" aria-label={play ? "To'xtatish" : 'Eshitish'} onClick={() => (play ? a.current?.pause() : void a.current?.play())}>
        {play ? (
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><rect x="3.5" y="3" width="3" height="10" rx="1" fill="currentColor" /><rect x="9.5" y="3" width="3" height="10" rx="1" fill="currentColor" /></svg>
        ) : (
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4.5 3.2v9.6a.6.6 0 00.9.5l7.6-4.8a.6.6 0 000-1L5.4 2.7a.6.6 0 00-.9.5z" fill="currentColor" /></svg>
        )}
      </button>
      <div
        className="aud-track"
        role="slider"
        tabIndex={0}
        aria-label="Audio joyi"
        aria-valuemin={0}
        aria-valuemax={Math.round(d)}
        aria-valuenow={Math.round(t)}
        aria-valuetext={`${mmss(t)} / ${mmss(d)}`}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          seek(((e.clientX - r.left) / r.width) * d);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') (e.preventDefault(), seek(t + 5));
          if (e.key === 'ArrowLeft') (e.preventDefault(), seek(t - 5));
        }}
      >
        <i style={{ width: `${d ? (t / d) * 100 : 0}%` }} />
      </div>
      <span className="aud-t">
        {mmss(t)} / {mmss(d)}
      </span>
    </div>
  );
}
