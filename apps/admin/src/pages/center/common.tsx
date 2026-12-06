import { useSyncExternalStore } from 'react';
import { api } from '../../api';
import type { AdminCenterMemberRow, AdminCenterRes } from '@marra/shared';
import { EXAM_COLOR, EXAM_SHORT } from '../../ui';

/** Markaz holati (o'rinlar, shartnoma) — dashboard va o'quvchilar sahifasi bir xil ma'lumotni ko'radi. */
type Snap = { data: AdminCenterRes | null; error: string | null };
let snap: Snap = { data: null, error: null };
let inflight: Promise<void> | null = null;
const subs = new Set<() => void>();

export function refreshCenterHome(): Promise<void> {
  if (inflight) return inflight;
  inflight = api<AdminCenterRes>('/center')
    .then((r) => void (snap = { data: r, error: null }))
    .catch((e: Error) => void (snap = { ...snap, error: e.message }))
    .finally(() => {
      inflight = null;
      subs.forEach((f) => f());
    });
  return inflight;
}
export function useCenterHome(): Snap {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      if (!snap.data && !inflight) void refreshCenterHome();
      return () => void subs.delete(f);
    },
    () => snap,
  );
}
/** Chiqishda (boshqa admin kirsa eski markaz ko'rinmasin). */
export const resetCenterHome = () => void (snap = { data: null, error: null });
/** Kirgan admin boshqa markazniki bo'lsa — eski holat tashlanadi. */
export function syncCenter(centerId: string | null | undefined) {
  if (snap.data && centerId && snap.data.center.id !== centerId) {
    snap = { data: null, error: null };
    void refreshCenterHome();
  }
}

const DAY = 86_400_000;
export function seatsLeft(h: AdminCenterRes | null): number | null {
  if (!h) return null;
  return Math.max(0, h.stats.seats - h.stats.activeGrants);
}
export function contractExpired(h: AdminCenterRes | null): boolean {
  return !!h?.stats.contractExpired;
}
/** Markaz o'chirilgan (Pro berib bo'lmaydi). */
export const centerInactive = (h: AdminCenterRes | null) => !!h && h.stats.active === false;
export const daysUntil = (iso: string | null | undefined) => (iso ? Math.ceil((new Date(iso).getTime() - Date.now()) / DAY) : null);

/** Maqsadlar: imtihon rangi nuqtasi + «IELTS · academic» (+ so'nggi ball). */
export function GoalChips({ goals }: { goals: AdminCenterMemberRow['goals'] }) {
  if (!goals.length) return <span className="mut">—</span>;
  return (
    <div className="row gap6 wrap">
      {goals.map((g, i) => (
        <span key={`${g.exam}:${g.subject}:${i}`} className="cell-ex small" title={g.examDate ? `Imtihon: ${g.examDate}` : undefined}>
          <i className="dot" style={{ background: EXAM_COLOR[g.exam] ?? '#c9c3b6' }} />
          {EXAM_SHORT[g.exam] ?? g.exam}
          {g.subject ? ` · ${g.subject}` : ''}
          {g.lastScore ? <b className="ml6">{g.lastScore}</b> : null}
        </span>
      ))}
    </div>
  );
}
