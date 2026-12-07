/**
 * Kunlik topshiriq (mockup 2-variant): bo'limlar rangli plitkalarda (foiz bilan to'ladi), tanlangan bo'lim ichidagi
 * vazifalar va Ustoz Nur izohi.
 */
import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { isoWeekday, tashkentToday, type DayRes, type PlanReason } from '@marra/shared';
import { api } from '../api';
import { useLoad } from '../hooks';
import { haptic } from '../telegram';
import { useActiveGoal } from '../components/shell';
import { CheckMark } from '../components/icons';
import { BackLink, ErrorBox, ListRow, Spinner, fmtDayStr, useBack, weekdayShort } from '../components/ui';
import { SECTION_LABEL, SectionIcon } from '../components/sections';
import { useOpenItem } from './Home';
import './path.css';

function reasonText(r: PlanReason | null): string | null {
  if (!r) return null;
  if (r.code === 'weak') return r.pct !== undefined ? `Zaif mavzu: ${r.pct}%` : 'Zaif mavzu';
  if (r.code === 'stretch') return 'Qiyinlik oshdi';
  if (r.code === 'due') return 'Takrorlash vaqti';
  if (r.code === 'quota') return 'Haftalik mashq';
  return null;
}

export function Day() {
  useBack('/plan');
  const { date = tashkentToday() } = useParams();
  const goal = useActiveGoal();
  const d = useLoad(() => (goal ? api<DayRes>(`/day?goalId=${encodeURIComponent(goal.id)}&date=${encodeURIComponent(date)}`) : Promise.resolve(null)), [goal?.id, date]);
  const { open, toast } = useOpenItem();
  const [pick, setPick] = useState<number | null>(null);
  if (!goal) return <Navigate to="/" replace />;
  if (d.paywall) return <Navigate to={`/unlock/${goal.id}`} replace />;
  if (d.error) return <div className="screen"><ErrorBox error={d.error} retry={d.reload} /></div>;
  if (!d.data) return <div className="screen"><Spinner /></div>;
  const day = d.data;
  const firstOpen = day.parts.findIndex((p) => p.pct < 100);
  const cur = pick ?? (firstOpen < 0 ? 0 : firstOpen);
  const part = day.parts[cur];
  return (
    <div className="screen st dy">
      <BackLink to="/plan" />
      <div className="dy-head">
        <div>
          <small className="mut">{weekdayShort(isoWeekday(date))}, {fmtDayStr(date)}</small>
          <h1 className="page-t">{day.dayNo}-kun</h1>
        </div>
        <span className="dy-pct">{day.pct}%</span>
      </div>
      {day.parts.length === 0 && <p className="mut">Bu kunda topshiriq yo'q — dam olish kuni.</p>}
      <div className="dy-parts">
        {day.parts.map((p, i) => (
          <button key={p.section} type="button" className={`dy-part sx-${p.section}${i === cur ? ' on' : ''}`} aria-pressed={i === cur} onClick={() => (haptic('select'), setPick(i))}>
            <span className="dy-fill" style={{ width: `${p.pct}%` }} aria-hidden />
            <span className="dy-ic"><SectionIcon section={p.section} /></span>
            <span className="dy-t">
              <b>{SECTION_LABEL[p.section]}</b>
              <small>{p.items.length > 1 ? `${p.items.length} ta · ` : ''}{p.minutes} daqiqa</small>
            </span>
            <b className="dy-n">{p.pct}%</b>
          </button>
        ))}
      </div>
      {part && (
        <section className="dy-items" aria-label={`${SECTION_LABEL[part.section]} ichida`}>
          <h2 className="h">{SECTION_LABEL[part.section]} ichida</h2>
          <div className="s-list">
            {part.items.map((i) => {
              const done = i.status === 'done';
              const why = reasonText(i.reason);
              return (
                <ListRow
                  key={i.id}
                  title={i.title}
                  sub={
                    <>
                      {done ? 'bajarildi' : `${i.minutes} daqiqa`}
                      {why && !done && <span className={`co-reason ${i.reason!.code}`}>{why}</span>}
                    </>
                  }
                  done={done}
                  end={done ? <CheckMark on /> : undefined}
                  onClick={() => open(i)}
                />
              );
            })}
          </div>
        </section>
      )}
      {day.coach && (
        <p className="dy-coach">
          <b>Ustoz Nur:</b> {day.coach}
        </p>
      )}
      {toast}
    </div>
  );
}
