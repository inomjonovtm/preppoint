import { useCallback, useEffect, useId, useState, type ReactNode } from 'react';
import katex from 'katex';
import { richToHtml } from '@marra/shared';
import { ApiError } from './api';
import { Chevron, Cross, confirmDialog } from './controls';

/** Asosiy UI to'plami: tugma, karta, maydon, holat belgilari, jadval, sahifalash, toast, yuklash holati. */

type BtnKind = 'primary' | 'ghost' | 'ink' | 'danger' | 'well' | 'bad';
export function Button({ kind = 'primary', small, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: BtnKind; small?: boolean }) {
  return <button type="button" {...p} className={`btn btn-${kind}${small ? ' btn-sm' : ''} ${p.className ?? ''}`} />;
}

export const Card = ({ title, sub, actions, children, className, flush }: { title?: ReactNode; sub?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; flush?: boolean }) => (
  <section className={`card${flush ? ' card-flush' : ''} ${className ?? ''}`}>
    {(title || actions) && (
      <header className="card-h">
        <div>
          {title && <h2>{title}</h2>}
          {sub && <p className="card-sub">{sub}</p>}
        </div>
        {actions && <div className="row gap8 wrap">{actions}</div>}
      </header>
    )}
    {children}
  </section>
);

/**
 * Maydon: yorliq + boshqaruv + izoh. Matn maydonlari uchun <label>; o'zimizning boshqaruvlar (Segmented, Toggle…)
 * uchun `group` — div + aria-labelledby.
 */
export function Field({ label, hint, children, group, className, error }: { label: ReactNode; hint?: ReactNode; children: ReactNode; group?: boolean; className?: string; error?: ReactNode }) {
  const id = useId();
  const inner = (
    <>
      <span className="field-l" id={`${id}-l`}>
        {label}
      </span>
      {children}
      {error ? <span className="field-e">{error}</span> : hint && <span className="field-h">{hint}</span>}
    </>
  );
  return group ? (
    <div className={`field ${className ?? ''}`} role="group" aria-labelledby={`${id}-l`}>
      {inner}
    </div>
  ) : (
    <label className={`field ${className ?? ''}`}>{inner}</label>
  );
}

export const Spinner = ({ inline }: { inline?: boolean }) => <div className={`spinner${inline ? ' spinner-in' : ''}`} role="status" aria-label="Yuklanmoqda" />;

/** Bo'sh holat: sarlavha, izoh va ixtiyoriy amal. */
export const Empty = ({ children, hint, action }: { children: ReactNode; hint?: ReactNode; action?: ReactNode }) => (
  <div className="empty">
    <b>{children}</b>
    {hint && <span>{hint}</span>}
    {action}
  </div>
);

export type Tone = 'neutral' | 'sat' | 'ielts' | 'milliy' | 'cefr' | 'ink' | 'bad' | 'lime' | 'line';
export const Badge = ({ tone = 'neutral', children, title }: { tone?: Tone; children: ReactNode; title?: string }) => (
  <span className={`badge badge-${tone}`} title={title}>
    {children}
  </span>
);
export type ExamTone = 'sat' | 'ielts' | 'milliy' | 'cefr';
export const examTone = (code: string): ExamTone => (code === 'sat' || code === 'ielts' || code === 'cefr' ? code : 'milliy');
/** Imtihon ranglari (DESIGN_SPEC): SAT ko'k, IELTS laym, Milliy marjon, CEFR — qora (ustida oq matn). */
export const EXAM_COLOR: Record<string, string> = { sat: '#2B4BFF', ielts: '#9CC400', milliy: '#FF6A4D', cefr: '#111111' };
export const EXAM_TITLE: Record<string, string> = { sat: 'SAT', ielts: 'IELTS', milliy: 'Milliy sertifikat', cefr: 'CEFR Multilevel' };
export const EXAM_SHORT: Record<string, string> = { sat: 'SAT', ielts: 'IELTS', milliy: 'Milliy', cefr: 'CEFR' };
export const EXAM_LIST = ['sat', 'ielts', 'milliy', 'cefr'] as const;
/** Segmented uchun imtihon tugmalari (tanlangani imtihon rangida). */
export const examSegOptions = (all?: string) => [...(all !== undefined ? [{ value: '', label: all }] : []), ...EXAM_LIST.map((c) => ({ value: c as string, label: EXAM_SHORT[c], tone: examTone(c) }))];
export const examOptions = (all?: string) => [...(all ? [{ value: '', label: all, text: all }] : []), ...EXAM_LIST.map((c) => ({ value: c as string, label: EXAM_TITLE[c], dot: EXAM_COLOR[c] }))];

/** Holat yozuvi: nuqta + matn (to'lov/buyurtma holatlari uchun). */
const STATUS: Record<string, [string, string]> = {
  paid: ["to'langan", 'ok'],
  pending: ['kutilmoqda', 'wait'],
  cancelled: ['bekor', 'off'],
  canceled: ['bekor', 'off'],
  refunded: ['qaytarilgan', 'bad'],
  active: ['faol', 'ok'],
  expired: ['tugagan', 'off'],
  scheduled: ['rejada', 'wait'],
  sending: ['yuborilmoqda', 'wait'],
  done: ['yuborildi', 'ok'],
  sent: ['yuborildi', 'ok'],
  failed: ['xato', 'bad'],
  submitted: ['yakunlangan', 'ok'],
  in_progress: ['davom etmoqda', 'wait'],
};
export const Status = ({ s, label }: { s: string; label?: string }) => {
  const [l, tone] = STATUS[s] ?? [s, 'off'];
  return (
    <span className={`st st-${tone}`}>
      <i />
      {label ?? l}
    </span>
  );
};

export const PageHead = ({ title, sub, actions }: { title: ReactNode; sub?: ReactNode; actions?: ReactNode }) => (
  <div className="page-h">
    <div className="page-h-t">
      <h1>{title}</h1>
      {sub && <div className="page-sub">{sub}</div>}
    </div>
    {actions && <div className="row gap8 wrap">{actions}</div>}
  </div>
);

/** Jadval qobig'i: sarlavha yopishqoq, ichida aylantirish. */
export const Table = ({ children, maxH, className }: { children: ReactNode; maxH?: number | string; className?: string }) => (
  <div className={`table-wrap ${className ?? ''}`} style={maxH !== undefined ? { maxHeight: maxH } : undefined}>
    <table>{children}</table>
  </div>
);

/** Qidiruv maydoni (tozalash tugmasi bilan). */
export function SearchInput({ value, onChange, placeholder, className, width }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string; width?: number }) {
  return (
    <div className={`search ${className ?? ''}`} style={width ? { width } : undefined}>
      <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" className="ico">
        <circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M10.6 10.6L14 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder ?? 'Qidirish'} />
      {value && (
        <button type="button" className="search-x" aria-label="Tozalash" onClick={() => onChange('')}>
          <Cross size={10} />
        </button>
      )}
    </div>
  );
}

export function Pager({ page, pageSize, total, onPage }: { page: number; pageSize: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total ? (page - 1) * pageSize + 1 : 0;
  const to = Math.min(total, page * pageSize);
  return (
    <div className="pager">
      <span>
        {from}–{to} · jami {fmtNum(total)}
      </span>
      <div className="row gap6">
        <button type="button" className="btn-ic btn-ic-well" aria-label="Oldingi sahifa" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          <Chevron dir="left" />
        </button>
        <span className="pager-n">
          {page} / {pages}
        </span>
        <button type="button" className="btn-ic btn-ic-well" aria-label="Keyingi sahifa" disabled={page >= pages} onClick={() => onPage(page + 1)}>
          <Chevron dir="right" />
        </button>
      </div>
    </div>
  );
}

/** Ma'lumot yuklash: { data, error, loading, reload }. */
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const reload = useCallback(() => {
    setLoading(true);
    fn()
      .then((d) => {
        setData(d);
        setError(null);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(reload, [reload]);
  return { data, error, loading, reload, setData };
}

export function Loadable<T>({ state, children }: { state: { data: T | null; error: string | null; loading: boolean }; children: (d: T) => ReactNode }) {
  if (state.error) return <div className="alert">{state.error}</div>;
  if (!state.data) return <Spinner />;
  return <>{children(state.data)}</>;
}

// ── Toast (amal tugmasi bilan — «Qaytarish») ──
type Toast = { id: number; text: string; bad?: boolean; action?: { label: string; run: () => void }; ms?: number };
let push: (t: Omit<Toast, 'id'>) => void = () => undefined;
export const toast = {
  ok: (text: string) => push({ text }),
  error: (e: unknown) => push({ text: e instanceof ApiError || e instanceof Error ? e.message : String(e), bad: true, ms: 6500 }),
  undo: (text: string, run: () => void) => push({ text, action: { label: 'Qaytarish', run }, ms: 7000 }),
};
export function ToastHost() {
  const [items, setItems] = useState<Toast[]>([]);
  useEffect(() => {
    let n = 0;
    push = (t) => {
      const id = ++n;
      setItems((x) => [...x.slice(-3), { ...t, id }]);
      setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), t.ms ?? 4000);
    };
  }, []);
  const drop = (id: number) => setItems((x) => x.filter((i) => i.id !== id));
  return (
    <div className="toasts" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={`toast${t.bad ? ' toast-bad' : ''}`} role={t.bad ? 'alert' : 'status'}>
          <span>{t.text}</span>
          {t.action && (
            <button type="button" className="toast-a" onClick={() => (t.action!.run(), drop(t.id))}>
              {t.action.label}
            </button>
          )}
          <button type="button" className="toast-x" aria-label="Yopish" onClick={() => drop(t.id)}>
            <Cross size={10} />
          </button>
        </div>
      ))}
    </div>
  );
}

/** Amal: xato — toast; `confirmText` berilsa avval tasdiqlash oynasi. */
export async function act(fn: () => Promise<unknown>, ok?: string, confirmText?: string, danger = true): Promise<boolean> {
  if (confirmText && !(await confirmDialog({ title: confirmText, ok: 'Ha, davom etish', danger }))) return false;
  try {
    await fn();
    if (ok) toast.ok(ok);
    return true;
  } catch (e) {
    toast.error(e);
    return false;
  }
}

export const renderMath = (tex: string, display: boolean) => katex.renderToString(tex, { displayMode: display, throwOnError: false });
/** Boy matn (markdown + KaTeX + rasm + jadval) — o'quvchi ko'radigan ko'rinishda. */
export const Rich = ({ text, className, inline }: { text: string; className?: string; inline?: boolean }) => {
  const Tag = inline ? 'span' : 'div';
  return <Tag className={`rich ${className ?? ''}`} dangerouslySetInnerHTML={{ __html: richToHtml(text, renderMath) }} />;
};

/** Sana jadvalda bo'linib ketmasligi uchun chiziqcha bo'linmaydigan (U+2011). */
const nb = (s: string) => s.replace(/-/g, '‑');
export const fmtDate = (iso: string | null | undefined) => (iso ? nb(new Date(iso).toLocaleString('uz-UZ', { timeZone: 'Asia/Tashkent', dateStyle: 'short', timeStyle: 'short' })) : '—');
export const fmtDay = (iso: string | null | undefined) => (iso ? nb(new Date(iso).toLocaleDateString('uz-UZ', { timeZone: 'Asia/Tashkent' })) : '—');
export const fmtNum = (n: number) => n.toLocaleString('ru-RU').replace(/\s/g, ' ');
export const fmtMoney = (amount: number, currency: string) => (currency === 'XTR' ? `${fmtNum(amount)} Stars` : `${fmtNum(amount)} so'm`);
