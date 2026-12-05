import { useCallback, useEffect, useState, type ReactNode } from 'react';
import katex from 'katex';
import { richToHtml } from '@marra/shared';
import { ApiError } from './api';

/** Kichik UI to'plami: tugma, karta, jadval, maydon, sahifalash, toast, yuklash holati. */

export function Button({ kind = 'primary', small, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'primary' | 'ghost' | 'ink' | 'danger'; small?: boolean }) {
  return <button type="button" {...p} className={`btn btn-${kind}${small ? ' btn-sm' : ''} ${p.className ?? ''}`} />;
}

export const Card = ({ title, actions, children, className }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) => (
  <section className={`card ${className ?? ''}`}>
    {(title || actions) && (
      <header className="card-h">
        {title && <h2>{title}</h2>}
        {actions && <div className="row gap8">{actions}</div>}
      </header>
    )}
    {children}
  </section>
);

export const Field = ({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) => (
  <label className="field">
    <span className="field-l">{label}</span>
    {children}
    {hint && <span className="field-h">{hint}</span>}
  </label>
);

export const Spinner = () => <div className="spinner" role="status" aria-label="Yuklanmoqda" />;
export const Empty = ({ children }: { children: ReactNode }) => <div className="empty">{children}</div>;
export const Badge = ({ tone = 'neutral', children }: { tone?: 'neutral' | 'sat' | 'ielts' | 'milliy' | 'ink' | 'bad'; children: ReactNode }) => <span className={`badge badge-${tone}`}>{children}</span>;
export const examTone = (code: string) => (code === 'sat' ? 'sat' : code === 'ielts' ? 'ielts' : 'milliy') as 'sat' | 'ielts' | 'milliy';

export function Pager({ page, pageSize, total, onPage }: { page: number; pageSize: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="pager">
      <Button kind="ghost" small disabled={page <= 1} onClick={() => onPage(page - 1)}>
        Oldingi
      </Button>
      <span>
        {page} / {pages} · jami {total}
      </span>
      <Button kind="ghost" small disabled={page >= pages} onClick={() => onPage(page + 1)}>
        Keyingi
      </Button>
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

// ── Toast ──
type Toast = { id: number; text: string; bad?: boolean };
let push: (t: Omit<Toast, 'id'>) => void = () => undefined;
export const toast = {
  ok: (text: string) => push({ text }),
  error: (e: unknown) => push({ text: e instanceof ApiError || e instanceof Error ? e.message : String(e), bad: true }),
};
export function ToastHost() {
  const [items, setItems] = useState<Toast[]>([]);
  useEffect(() => {
    let n = 0;
    push = (t) => {
      const id = ++n;
      setItems((x) => [...x, { ...t, id }]);
      setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 4500);
    };
  }, []);
  return (
    <div className="toasts" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={`toast${t.bad ? ' toast-bad' : ''}`}>
          {t.text}
        </div>
      ))}
    </div>
  );
}

/** Tasdiqlash bilan amal: xato toast bo'ladi. */
export async function act(fn: () => Promise<unknown>, ok?: string, confirmText?: string): Promise<boolean> {
  if (confirmText && !window.confirm(confirmText)) return false;
  try {
    await fn();
    if (ok) toast.ok(ok);
    return true;
  } catch (e) {
    toast.error(e);
    return false;
  }
}

export const Rich = ({ text }: { text: string }) => (
  <span className="rich" dangerouslySetInnerHTML={{ __html: richToHtml(text, (tex, display) => katex.renderToString(tex, { displayMode: display, throwOnError: false })) }} />
);

export const fmtDate = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleString('uz-UZ', { timeZone: 'Asia/Tashkent', dateStyle: 'short', timeStyle: 'short' }) : '—');
export const fmtDay = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleDateString('uz-UZ', { timeZone: 'Asia/Tashkent' }) : '—');
export const fmtNum = (n: number) => n.toLocaleString('ru-RU').replace(/ /g, ' ');
export const fmtMoney = (amount: number, currency: string) => (currency === 'XTR' ? `${fmtNum(amount)} Stars` : `${fmtNum(amount)} so'm`);
