import { useEffect, useSyncExternalStore } from 'react';
import type { AdminClientErrorRow, AdminReportRow, Paged } from '@marra/shared';
import { api } from './api';

/** Mijoz (Mini App / veb) JavaScript xatosi — GET /api/admin/client-errors (shartnoma: AdminClientErrorRow). */
export type ClientErrorRow = AdminClientErrorRow;

export const REASON_LABEL: Record<AdminReportRow['reason'], string> = {
  wrong_answer: "Javob noto'g'ri",
  typo: 'Imlo xatosi',
  unclear: 'Tushunarsiz',
  other: 'Boshqa',
};

// ── Ochiq shikoyatlar soni (menyudagi belgi) — bitta umumiy holat, sahifalar amaldan keyin yangilaydi ──
let openCount: number | null = null;
const subs = new Set<() => void>();
let inflight: Promise<void> | null = null;

export function refreshOpenReports(): Promise<void> {
  if (inflight) return inflight;
  inflight = api<Paged<AdminReportRow>>('/reports', { query: { status: 'open', page: 1, pageSize: 1 } })
    .then((r) => void (openCount = typeof r?.total === 'number' ? r.total : null))
    .catch(() => void (openCount = null))
    .finally(() => {
      inflight = null;
      subs.forEach((f) => f());
    });
  return inflight;
}

/** Ochiq shikoyatlar soni; `enabled` — ruxsat bo'lsa so'raladi, har 2 daqiqada yangilanadi. */
export function useOpenReports(enabled: boolean): number | null {
  const n = useSyncExternalStore(
    (f) => (subs.add(f), () => void subs.delete(f)),
    () => openCount,
  );
  useEffect(() => {
    if (!enabled) return;
    void refreshOpenReports();
    const t = setInterval(() => document.visibilityState === 'visible' && void refreshOpenReports(), 120_000);
    return () => clearInterval(t);
  }, [enabled]);
  return enabled ? n : null;
}

/** Brauzer nomi va versiyasi (User-Agent dan qisqa ko'rinish). */
export function shortUA(ua: string): string {
  if (!ua) return '—';
  const tg = /Telegram/i.test(ua) ? ' · Telegram' : '';
  const os = /iPhone|iPad|iPod/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : '';
  const m = /(Edg|OPR|YaBrowser|SamsungBrowser|Firefox|CriOS|Chrome|Version)\/(\d+)/.exec(ua);
  const name = m ? ({ Edg: 'Edge', OPR: 'Opera', YaBrowser: 'Yandex', SamsungBrowser: 'Samsung', CriOS: 'Chrome', Version: 'Safari' } as Record<string, string>)[m[1]] ?? m[1] : 'Brauzer';
  return `${name}${m ? ` ${m[2]}` : ''}${os ? ` · ${os}` : ''}${tg}`;
}

/** Matnni buferga nusxalash (eski brauzerlar uchun zaxira yo'l bilan). */
export async function copyText(s: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(s);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = s;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}
