import { useParams } from 'react-router-dom';
import type { PlanItemView, PlanRes } from '@marra/shared';
import { api } from '../api';
import { BackLink, ErrorBox, Spinner, fmtDayStr, useBack, usePaywall, weekdayShort } from '../components/ui';
import { useLoad } from '../hooks';
import { useOpenItem } from './Home';
import { isoWeekday, tashkentToday } from '@marra/shared';

const KIND: Record<string, string> = { diagnostic: 'Daraja testi', mock: "To'liq mock", practice: 'Mashq', review: 'Takrorlash' };

export function Plan() {
  useBack('/');
  const { goalId } = useParams();
  const s = useLoad(() => api<PlanRes>(`/plan?goalId=${goalId}`), [goalId]);
  const { open, toast } = useOpenItem();
  const paywall = usePaywall();
  const today = tashkentToday();
  if (s.error) return <div className="screen no-tab"><BackLink to="/" /><ErrorBox error={s.error} retry={s.reload} /></div>;
  if (!s.data) return <Spinner />;
  const { goal, items, lockedFrom } = s.data;
  const done = items.filter((i) => i.status === 'done').length;
  const open_ = items.filter((i) => !i.locked);
  const locked = items.filter((i) => i.locked);
  const byDay = new Map<string, PlanItemView[]>();
  for (const i of open_) byDay.set(i.date, [...(byDay.get(i.date) ?? []), i]);
  const lockedDays = new Set(locked.map((i) => i.date)).size;
  return (
    <div className="screen no-tab">
      <BackLink to="/" />
      <div className="title">Reja · {goal.subjectTitle}</div>
      <div className="track dark"><i style={{ width: `${items.length ? (done / items.length) * 100 : 0}%` }} /></div>
      <div className="small mut" style={{ marginTop: -6 }}>
        {done} / {items.length} vazifa · imtihon {fmtDayStr(goal.examDate)} ({goal.daysLeft} kun)
      </div>
      <div className="card" style={{ padding: '6px 18px' }}>
        {[...byDay.entries()].map(([day, list]) => (
          <div key={day} className="plan-day">
            <div className="plan-d">
              <b>{Number(day.slice(8, 10))}</b>
              <span>{day === today ? 'BUGUN' : weekdayShort(isoWeekday(day)).toUpperCase()}</span>
            </div>
            <div className="stack8 grow">
              {list.map((i) => (
                <button key={i.id} className="plan-it" onClick={() => i.status !== 'missed' && open(i)} disabled={i.status === 'missed'}>
                  <span className={`dot${i.status === 'done' ? ' ink' : i.status === 'missed' ? ' miss' : ''}`} />
                  <span>
                    <b>{i.title}</b>
                    <small>{i.status === 'done' ? 'Bajarildi' : i.status === 'missed' ? "O'tkazib yuborilgan — keyingi kunga ko'chirildi" : `${KIND[i.kind]} · ${i.minutes} daqiqa`}</small>
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))}
        {byDay.size === 0 && <div className="empty">Reja bo'sh</div>}
      </div>
      {lockedFrom && locked.length > 0 && (
        <div className="lock">
          <b>Qolgan {lockedDays} kun — Pro'da</b>
          <p>{fmtDayStr(lockedFrom)} dan imtihongacha: {locked.filter((i) => i.kind === 'mock').length} ta mock va {locked.filter((i) => i.kind === 'practice').length} ta mashq.</p>
          <button className="btn btn-lime" onClick={() => paywall('plan_locked')}>Pro bilan ochish</button>
        </div>
      )}
      {toast}
    </div>
  );
}
