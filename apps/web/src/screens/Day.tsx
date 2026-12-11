/**
 * Bir kunlik reja (minimal v2, 2026-12-07): orqaga, sarlavha («Dushanba, 7-dekabr»), bitta xulosa qatori
 * (vazifa · daqiqa · foiz) va vazifalar — Reja'dagi «Bugun» kartasi bilan bir xil qatorlar (pv-row, pv-dot).
 * Bitta asosiy tugma — keyingi bajarilmagan vazifa. Bo'lim plitkalari, foiz chiziqlari va sabab chiplari olib tashlandi;
 * Ustoz izohi faqat vazifasiz (dam olish) kunida ko'rinadi.
 */
import { Navigate, useParams } from 'react-router-dom';
import { isoWeekday, tashkentToday, type DayRes } from '@marra/shared';
import { api } from '../api';
import { useLoad } from '../hooks';
import { useActiveGoal } from '../components/shell';
import { BackLink, ErrorBox, Spinner, fmtDayStr, useBack } from '../components/ui';
import { useOpenItem } from './Home';
import './path.css';

const WEEKDAY_FULL = ['', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'];

const Tick = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
    <path d="M2.5 6.2 5 8.5l4.5-5" fill="none" stroke="#1C1D21" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export function Day() {
  useBack('/plan');
  const { date = tashkentToday() } = useParams();
  const goal = useActiveGoal();
  const d = useLoad(() => (goal ? api<DayRes>(`/day?goalId=${encodeURIComponent(goal.id)}&date=${encodeURIComponent(date)}`) : Promise.resolve(null)), [goal?.id, date]);
  const { open, toast, busy } = useOpenItem();
  if (!goal) return <Navigate to="/" replace />;
  if (d.paywall) return <Navigate to={`/unlock/${goal.id}`} replace />;

  const day = d.data;
  const items = day ? day.parts.flatMap((p) => p.items) : [];
  const minutes = items.reduce((s, i) => s + i.minutes, 0);
  const current = items.find((i) => i.status !== 'done') ?? null;
  const started = items.some((i) => i.status === 'done');

  return (
    <div className="screen st dy">
      <BackLink to="/plan" />
      <div className="dy-head">
        <h1 className="page-t">
          {WEEKDAY_FULL[isoWeekday(date)]}, {fmtDayStr(date)}
        </h1>
        {day && <small className="tnum">{items.length ? `${items.length} vazifa · ${minutes} daq · ${day.pct}% bajarildi` : 'Dam olish kuni'}</small>}
      </div>
      {d.error && <ErrorBox error={d.error} retry={d.reload} />}
      {!day && !d.error && <Spinner />}
      {day && items.length === 0 && <p className="dy-note">{day.coach || "Bu kunda vazifa yo'q."}</p>}
      {day && items.length > 0 && (
        <section className="pv-today dy-tasks" aria-label="Vazifalar">
          <ol className="pv-list">
            {items.map((it) => {
              const st = it.status === 'done' ? 'done' : it === current ? 'now' : 'next';
              return (
                <li key={it.id}>
                  <button
                    type="button"
                    className={`pv-row ${st}`}
                    onClick={() => void open(it)}
                    disabled={busy}
                    aria-label={`${it.title}, ${it.minutes} daqiqa${st === 'done' ? ', bajarildi' : ''}`}
                  >
                    <span className="pv-dot" aria-hidden>{st === 'done' && <Tick />}</span>
                    <span className="pv-t">{it.title}</span>
                    <span className="pv-m">{it.minutes} daq</span>
                  </button>
                </li>
              );
            })}
          </ol>
          {current ? (
            <button type="button" className="pv-go" onClick={() => void open(current)} disabled={busy}>
              {started ? 'Davom etish' : 'Boshlash'}
            </button>
          ) : (
            <p className="pv-rest">Bu kun bajarildi.</p>
          )}
        </section>
      )}
      {toast}
    </div>
  );
}
