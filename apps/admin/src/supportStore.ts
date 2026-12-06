import { useEffect, useSyncExternalStore } from 'react';
import type { AdminSupportListRes } from '@marra/shared';
import { api } from './api';

/** Ochiq murojaatlar soni (menyudagi belgi) — bitta umumiy holat; sahifa javobdan keyin yangilaydi. */
let openCount: number | null = null;
const subs = new Set<() => void>();
let inflight: Promise<void> | null = null;

/** Ro'yxat sahifasi o'zi olgan sonni beradi (qo'shimcha so'rovsiz). */
export function setOpenSupport(n: number) {
  if (openCount === n) return;
  openCount = n;
  subs.forEach((f) => f());
}

export function refreshOpenSupport(): Promise<void> {
  if (inflight) return inflight;
  inflight = api<AdminSupportListRes>('/support', { query: { status: 'open', page: 1, pageSize: 1 } })
    .then((r) => void (openCount = typeof r?.counts?.open === 'number' ? r.counts.open : typeof r?.total === 'number' ? r.total : null))
    .catch(() => void (openCount = null))
    .finally(() => {
      inflight = null;
      subs.forEach((f) => f());
    });
  return inflight;
}

/** `enabled` — ruxsat bo'lsa so'raladi, har daqiqada (sahifa ko'rinib tursa) yangilanadi. */
export function useOpenSupport(enabled: boolean): number | null {
  const n = useSyncExternalStore(
    (f) => (subs.add(f), () => void subs.delete(f)),
    () => openCount,
  );
  useEffect(() => {
    if (!enabled) return;
    void refreshOpenSupport();
    const t = setInterval(() => document.visibilityState === 'visible' && void refreshOpenSupport(), 60_000);
    return () => clearInterval(t);
  }, [enabled]);
  return enabled ? n : null;
}
