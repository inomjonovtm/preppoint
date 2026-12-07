import { useCallback, useEffect, useState } from 'react';
import { PaywallError } from './api';

/** Ma'lumot yuklash: { data, error, loading, reload, setData }. */
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  /** Server 402 (Pro kerak) qaytardi — ekran to'lov oynasiga yo'naltirishi mumkin. */
  const [paywall, setPaywall] = useState(false);
  const reload = useCallback(() => {
    setLoading(true);
    fn()
      .then((d) => {
        setData(d);
        setError(null);
        setPaywall(false);
      })
      .catch((e: Error) => {
        setError(e.message);
        setPaywall(e instanceof PaywallError);
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(reload, [reload]);
  return { data, error, loading, reload, setData, paywall };
}

/** CSS media so'rovi (masalan, keng ekran) — o'zgarganda qayta chiziladi. */
export function useMedia(query: string): boolean {
  const [on, setOn] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const f = () => setOn(m.matches);
    f();
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, [query]);
  return on;
}

/** localStorage'dan JSON o'qish/yozish (xatolarsiz). */
export function readStore<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : (JSON.parse(v) as T);
  } catch {
    return fallback;
  }
}
export function writeStore(key: string, value: unknown): void {
  try {
    if (value === null || value === undefined) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* noop */
  }
}
