/**
 * Reja (minimal v2, 2026-12-07 maketi «v2 · Reja»): faqat reja — ortiqcha tugma va ma'lumot yo'q.
 *  1) maqsad bitta qatorda: hozirgi ball → maqsad, necha kun qoldi, ingichka chiziq;
 *  2) «Bugun» — vazifalar tartib bilan (bajarildi / hozir / keyingi) va bitta asosiy tugma;
 *  3) shu hafta (Du–Ya) rangli kvadratlar va bitta izoh (keyingi mock yoki o'tkazilgan kunlar).
 * Ustoz izohi — AI bo'limida; ko'nikmalar — Profil → Natijalarim.
 */
import { Link, Navigate } from 'react-router-dom';
import { addDaysStr, isoWeekday, tashkentToday, type ExamCode, type GoalSummary, type PathDay, type PathRes, type PlanItemView, type TodayRes } from '@marra/shared';
import { api } from '../api';
import { useOpenItem } from './Home';
import { useLoad } from '../hooks';
import { haptic } from '../telegram';
import { useActiveGoal } from '../components/shell';
import { ExamChip } from '../components/examSwitch';
import { ErrorBox, Spinner, weekdayShort } from '../components/ui';
import './path.css';

const WEEKDAY_FULL = ['', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'];
const STATE_LABEL: Record<PathDay['state'] | 'rest', string> = { done: 'bajarildi', partial: 'qisman', missed: "o'tkazildi", today: 'bugun', todo: 'reja', mock: 'mock kuni', locked: 'hali ochilmagan', rest: 'dam olish' };
/** Imtihon shkalasi (ball → maqsad chizig'i). */
const SCALE: Partial<Record<ExamCode, [number, number]>> = { sat: [400, 1600], ielts: [0, 9], cefr: [0, 75] };

const Tick = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
    <path d="M2.5 6.2 5 8.5l4.5-5" fill="none" stroke="#111" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** 1) Maqsad: ball → maqsad · kun. */
function GoalLine({ g }: { g: GoalSummary }) {
  const sc = SCALE[g.examCode];
  const value = g.predicted ?? g.lastScore;
  const shown = g.predictedDisplay ?? g.lastScoreDisplay;
  const pos = (v: number) => (sc ? Math.max(0, Math.min(100, ((v - sc[0]) / (sc[1] - sc[0])) * 100)) : 0);
  return (
    <section className="pv-goal" aria-label="Maqsad">
      <div className="pv-goal-t">
        <span>
          <b className="tnum">{shown ?? '—'}</b> <span className="mut">→ {g.target}</span>
        </span>
        <span className="mut pv-days">{g.daysLeft} kun</span>
      </div>
      {sc && (
        <div className="pv-goal-bar" aria-hidden>
          <i style={{ width: `${value !== null ? pos(value) : 0}%` }} />
          <u style={{ left: `${pos(g.target)}%` }} />
        </div>
      )}
    </section>
  );
}

/** 2) Bugun: tartibli vazifalar va bitta tugma. */
function Today({ items }: { items: PlanItemView[] }) {
  const { open, toast, busy } = useOpenItem();
  const total = items.reduce((a, i) => a + i.minutes, 0);
  const current = items.find((i) => i.status !== 'done');
  const started = items.some((i) => i.status === 'done');
  return (
    <section className="pv-today" aria-label="Bugun">
      <div className="pv-today-h">
        <h2>Bugun</h2>
        {total > 0 && <span>{total} daq</span>}
      </div>
      {items.length === 0 ? (
        <p className="pv-rest">Bugun dam olish kuni.</p>
      ) : (
        <ol className="pv-list">
          {items.map((it) => {
            const st = it.status === 'done' ? 'done' : it === current ? 'now' : 'next';
            return (
              <li key={it.id}>
                <button type="button" className={`pv-row ${st}`} onClick={() => void open(it)} disabled={busy}>
                  <span className="pv-dot" aria-hidden>{st === 'done' && <Tick />}</span>
                  <span className="pv-t">{it.title}</span>
                  <span className="pv-m">{it.minutes} daq</span>
                </button>
              </li>
            );
          })}
        </ol>
      )}
      {current ? (
        <button type="button" className="pv-go" onClick={() => void open(current)} disabled={busy}>
          {started ? 'Davom etish' : 'Boshlash'}
        </button>
      ) : (
        items.length > 0 && <p className="pv-rest">Bugungi reja bajarildi.</p>
      )}
      {toast}
    </section>
  );
}

/** 3) Shu hafta: Du–Ya (ro'yxatda faqat o'qish kunlari — qolgani dam). */
function Week({ p }: { p: PathRes }) {
  const today = tashkentToday();
  const monday = addDaysStr(today, 1 - isoWeekday(today));
  const byDate = new Map(p.days.map((d) => [d.date, d]));
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = addDaysStr(monday, i);
    const d = byDate.get(date);
    const state: PathDay['state'] | 'rest' = !d ? 'rest' : date === today && d.state !== 'done' ? 'today' : d.state;
    return { date, state, locked: d?.state === 'locked' };
  });
  const missed = p.days.filter((d) => d.date < today && d.state === 'missed').length;
  const note = missed > 0 ? `${missed} kun o'tkazildi — vazifalari keyingi kunlarga ko'chdi` : p.next ? `${WEEKDAY_FULL[isoWeekday(p.next.date)]} — ${p.next.label.toLowerCase()}` : null;
  return (
    <section className="pv-week" aria-label="Shu hafta">
      <div className="pv-days7" role="list">
        {week.map((d) => {
          const label = `${WEEKDAY_FULL[isoWeekday(d.date)]}: ${STATE_LABEL[d.state]}`;
          const inner = (
            <>
              <small>{weekdayShort(isoWeekday(d.date))}</small>
              <span />
            </>
          );
          return d.state === 'rest' || d.locked ? (
            <span key={d.date} role="listitem" className={`pv-d s-${d.state}`} aria-label={label}>
              {inner}
            </span>
          ) : (
            <Link key={d.date} role="listitem" to={`/day/${d.date}`} className={`pv-d s-${d.state}`} aria-label={label} onClick={() => haptic('tap')}>
              {inner}
            </Link>
          );
        })}
      </div>
      {note && <p className="pv-note">{note}</p>}
    </section>
  );
}

export function Path() {
  const goal = useActiveGoal();
  const p = useLoad(() => (goal ? api<PathRes>(`/path?goalId=${encodeURIComponent(goal.id)}`) : Promise.resolve(null)), [goal?.id]);
  const t = useLoad(() => (goal ? api<TodayRes>('/today') : Promise.resolve(null)), [goal?.id]);
  const tg = t.data?.goals.find((x) => x.goal.id === goal?.id) ?? null;
  return (
    <div className="screen st pa pv">
      <div className="pv-head">
        <h1 className="page-t">Reja</h1>
        <ExamChip />
      </div>
      {!goal && <p className="mut">Bu imtihon uchun maqsad yo'q — yuqoridagi tugmadan qo'shing.</p>}
      {/* shu imtihon Pro'si yo'q (boshqa imtihon Pro'si bor) — to'lov oynasi */}
      {p.paywall && goal && <Navigate to={`/unlock/${goal.id}`} replace />}
      {(p.error || t.error) && !p.paywall && <ErrorBox error={(p.error ?? t.error)!} retry={() => (p.reload(), t.reload())} />}
      {goal && (!p.data || !t.data) && !p.error && !t.error && <Spinner />}
      {goal && t.data && <GoalLine g={tg?.goal ?? goal} />}
      {tg && !tg.locked && <Today items={tg.items} />}
      {p.data && <Week p={p.data} />}
    </div>
  );
}
