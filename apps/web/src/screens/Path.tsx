/**
 * Reja — A variant «Kunlar lentasi» (2026-12-07 tanlovi):
 *  1) sarlavha: oy nomi, o'ngda imtihon va necha kun qolgani;
 *  2) kunlar lentasi (3 kun oldin … bugun … 3 kun keyin): har kun holat nuqtasi bilan. Faqat ko'rsatadi —
 *     boshqa kunlarga o'tib bo'lmaydi (foydalanuvchi talabi), vazifalar faqat bugun uchun ochiladi;
 *  3) «Bugun» — vazifalar kartalar sifatida: bajarilgani xira, hozirgisi ko'k (boshlash tugmasi), keyingilari oq.
 */
import { Navigate } from 'react-router-dom';
import { addDaysStr, isoWeekday, tashkentToday, type PathDay, type PathRes, type PlanItemView, type TodayRes } from '@marra/shared';
import { api } from '../api';
import { useOpenItem } from './Home';
import { useLoad } from '../hooks';
import { useActiveGoal } from '../components/shell';
import { EXAM_SHORT, ErrorBox, MONTH_NAMES, Spinner, weekdayShort } from '../components/ui';
import './path.css';

const WEEKDAY_FULL = ['', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'];
type DayState = PathDay['state'] | 'rest';
const STATE_LABEL: Record<DayState, string> = { done: 'bajarildi', partial: 'qisman', missed: "o'tkazildi", today: 'bugun', todo: 'reja', mock: 'mock kuni', locked: 'reja', rest: 'dam olish' };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Kunlar lentasi — faqat ko'rinish (bosilmaydi). */
function DayStrip({ p }: { p: PathRes }) {
  const today = tashkentToday();
  const byDate = new Map(p.days.map((d) => [d.date, d]));
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = addDaysStr(today, i - 3);
    const d = byDate.get(date);
    const state: DayState = !d ? 'rest' : d.state;
    return { date, state, isToday: date === today };
  });
  return (
    <ol className="rj-strip" aria-label="Kunlar">
      {days.map((d) => (
        <li key={d.date} className={`rj-day s-${d.state}${d.isToday ? ' today' : ''}`} aria-current={d.isToday ? 'date' : undefined} aria-label={`${WEEKDAY_FULL[isoWeekday(d.date)]}, ${Number(d.date.slice(8, 10))}: ${d.isToday ? 'bugun' : STATE_LABEL[d.state]}`}>
          <small>{weekdayShort(isoWeekday(d.date))}</small>
          <b>{Number(d.date.slice(8, 10))}</b>
          <i aria-hidden />
        </li>
      ))}
    </ol>
  );
}

const Play = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden>
    <path d="M7 4l13 8-13 8z" fill="currentColor" />
  </svg>
);

/** Bugungi vazifalar — kartalar; hozirgisi ajratilgan. */
function TodayCards({ items }: { items: PlanItemView[] }) {
  const { open, toast, busy } = useOpenItem();
  const current = items.find((i) => i.status !== 'done') ?? null;
  const doneN = items.filter((i) => i.status === 'done').length;
  const total = items.reduce((a, i) => a + i.minutes, 0);
  return (
    <section className="rj-today" aria-label="Bugun">
      <div className="rj-today-h">
        <h2>Bugun</h2>
        {items.length > 0 && <span>{doneN} / {items.length} · {total} daq</span>}
      </div>
      {items.length === 0 ? (
        <p className="rj-rest">Bugun dam olish kuni.</p>
      ) : (
        <ol className="rj-cards">
          {items.map((it, n) => {
            const st = it.status === 'done' ? 'done' : it === current ? 'now' : 'next';
            return (
              <li key={it.id}>
                <button type="button" className={`rj-card ${st}`} onClick={() => void open(it)} disabled={busy} aria-label={`${it.title}, ${it.minutes} daqiqa${st === 'done' ? ', bajarildi' : st === 'now' ? ', boshlash' : ''}`}>
                  <span className="rj-n" aria-hidden>{st === 'done' ? '✓' : n + 1}</span>
                  <span className="rj-t">
                    <b>{it.title}</b>
                    <small>{it.minutes} daq</small>
                  </span>
                  {st === 'now' && (
                    <span className="rj-play" aria-hidden>
                      <Play />
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ol>
      )}
      {items.length > 0 && !current && <p className="rj-rest">Bugungi reja bajarildi.</p>}
      {toast}
    </section>
  );
}

export function Path() {
  const goal = useActiveGoal();
  const p = useLoad(() => (goal ? api<PathRes>(`/path?goalId=${encodeURIComponent(goal.id)}`) : Promise.resolve(null)), [goal?.id]);
  const t = useLoad(() => (goal ? api<TodayRes>('/today') : Promise.resolve(null)), [goal?.id]);
  const tg = t.data?.goals.find((x) => x.goal.id === goal?.id) ?? null;
  const today = tashkentToday();
  return (
    <div className="screen st pa">
      <div className="rj-head">
        <h1 className="page-t">{cap(MONTH_NAMES[Number(today.slice(5, 7)) - 1])}</h1>
        {goal && <span className="rj-meta">{EXAM_SHORT[goal.examCode]} · {goal.daysLeft} kun qoldi</span>}
      </div>
      {!goal && <p className="mut">Bu imtihon uchun maqsad yo'q — Bosh sahifadagi imtihon tugmasidan qo'shing.</p>}
      {/* shu imtihon Pro'si yo'q (boshqa imtihon Pro'si bor) — to'lov oynasi */}
      {p.paywall && goal && <Navigate to={`/unlock/${goal.id}`} replace />}
      {(p.error || t.error) && !p.paywall && <ErrorBox error={(p.error ?? t.error)!} retry={() => (p.reload(), t.reload())} />}
      {goal && (!p.data || !t.data) && !p.error && !t.error && <Spinner />}
      {p.data && <DayStrip p={p.data} />}
      {tg && !tg.locked && <TodayCards items={tg.items} />}
    </div>
  );
}
