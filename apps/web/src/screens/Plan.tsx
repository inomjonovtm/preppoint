import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { addDaysStr, isoWeekday, tashkentToday, type GoalSummary, type PlanItemView, type PlanRes } from '@marra/shared';
import { api } from '../api';
import { useSession } from '../session';
import { haptic } from '../telegram';
import { BackLink, EXAM_SHORT, ErrorBox, MONTH_NAMES, SecHead, Spinner, fmtDayStr, fmtUzs, useBack, usePaywall, weekdayShort } from '../components/ui';
import { CountUp, Fill } from '../components/motion';
import { useLoad } from '../hooks';
import { fullDay, useOpenItem } from './Home';
import './plan.css';

const KIND: Record<string, string> = { diagnostic: 'Daraja testi', mock: "To'liq mock", practice: 'Mashq', review: 'Takrorlash', vocab: "Lug'at", speaking: 'Speaking' };
const WEEKDAY_FULL = ['', 'dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba', 'yakshanba'];
// namuna hafta: har o'quv kuni uchun bloklar kengligi (%) — matn yo'q, faqat shakl
const BARS = [[92, 64, 40], [78, 52], [86, 70, 34], [60, 88], [94, 46, 58], [72, 40], [84, 62, 30]];

/** Tekin foydalanuvchi: reja yopiq — kelasi 7 kunning xira namunasi va Pro taklifi. */
function LockedPlan({ goal }: { goal: GoalSummary }) {
  const nav = useNavigate();
  const { config } = useSession();
  const today = tashkentToday();
  const days = Array.from({ length: 7 }, (_, i) => addDaysStr(today, i));
  const study = new Set(goal.studyDays);
  const price = config.plansUzs?.pro.monthly ? fmtUzs(config.plansUzs.pro.monthly) : null;
  return (
    <section className="pg-gate" aria-labelledby="pg-gate-t">
      <div className="pg-week" aria-hidden>
        {days.map((d, i) => {
          const on = study.has(isoWeekday(d));
          return (
            <div key={d} className={`pg-col${on ? '' : ' off'}${i === 0 ? ' today' : ''}`}>
              <span className="pg-wd">{weekdayShort(isoWeekday(d))}</span>
              <b className="pg-dn">{Number(d.slice(8, 10))}</b>
              <div className="pg-bars">
                {on ? BARS[i].map((w, k) => <i key={k} className={k === 0 ? 'a' : ''} style={{ width: `${w}%` }} />) : <i className="rest" />}
              </div>
            </div>
          );
        })}
      </div>
      <div className="pg-panel">
        <span className="pg-tag">Pro</span>
        <h2 id="pg-gate-t">Imtihongacha shaxsiy reja</h2>
        <p>
          {goal.daysLeft} kun, kuniga {goal.minutesPerDay} daqiqa, haftasiga {goal.studyDays.length} kun — reja shu jadvalga va daraja testingiz natijasiga qarab tuziladi.
          Pro bilan ochiladi.
        </p>
        <ul>
          <li>Kunma-kun vazifalar: zaif mavzular birinchi</li>
          <li>Har hafta to'liq mock va ball dinamikasi</li>
          <li>Botda kunlik eslatma, o'tkazib yuborilgani ko'chadi</li>
        </ul>
        <button type="button" className="btn btn-lime btn-block" onClick={() => (haptic('tap'), nav(`/pro?exam=${goal.examCode}`))}>
          Rejani ochish{price ? ` · ${price} / oy` : ''}
        </button>
      </div>
    </section>
  );
}

export function Plan() {
  useBack('/');
  const { goalId } = useParams();
  const s = useLoad(() => api<PlanRes>(`/plan?goalId=${goalId}`), [goalId]);
  const { open, toast } = useOpenItem();
  const paywall = usePaywall();
  const today = tashkentToday();
  // reja qaysi imtihonniki bo'lsa — urg'u rangi shu
  const examCode = s.data?.goal.examCode;
  useEffect(() => {
    if (!examCode) return;
    const root = document.documentElement;
    const prev = root.dataset.exam;
    root.dataset.exam = examCode;
    return () => {
      if (prev) root.dataset.exam = prev;
    };
  }, [examCode]);
  if (s.error) return <div className="screen no-tab"><BackLink to="/" /><ErrorBox error={s.error} retry={s.reload} /></div>;
  if (!s.data) return <Spinner />;
  const { goal, items, lockedFrom } = s.data;
  const done = items.filter((i) => i.status === 'done').length;
  const open_ = items.filter((i) => !i.locked);
  const locked = items.filter((i) => i.locked);
  const byDay = new Map<string, PlanItemView[]>();
  for (const i of open_) byDay.set(i.date, [...(byDay.get(i.date) ?? []), i]);
  const lockedDays = new Set(locked.map((i) => i.date)).size;
  const label = goal.examCode === 'milliy' ? goal.subjectTitle : EXAM_SHORT[goal.examCode];
  if (s.data.locked) {
    return (
      <div className="screen no-tab st">
        <BackLink to="/" />
        <div className="page-h">
          <h1 className="page-t">
            <small>{label} · imtihon {fullDay(goal.examDate).toLowerCase()}</small>
            Reja
          </h1>
        </div>
        <LockedPlan goal={goal} />
      </div>
    );
  }
  const pct = items.length ? (done / items.length) * 100 : 0;
  const hasToday = byDay.has(today);
  return (
    <div className="screen no-tab st">
      <BackLink to="/" />
      <div className="page-h">
        <h1 className="page-t">
          <small>{label} · imtihon {fullDay(goal.examDate).toLowerCase()}</small>
          Reja
        </h1>
      </div>
      <div className="plan-hero">
        <div>
          <div className="k">Bajarilgan vazifalar</div>
          <div className="big"><CountUp value={String(done)} ms={800} /><small>/ {items.length}</small></div>
        </div>
        <div className="grow stack8">
          <div className="htrack"><Fill pct={pct} delay={0.25} /></div>
          <div className="between small" style={{ fontWeight: 600 }}>
            <span>Imtihongacha {goal.daysLeft} kun</span>
            <span>{goal.minutesPerDay} daqiqa / kun</span>
          </div>
        </div>
      </div>
      <SecHead title="Kunlar">
        {hasToday && <button type="button" className="lnk" onClick={() => document.getElementById('plan-today')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>Bugunga o'tish</button>}
      </SecHead>
      {byDay.size === 0 ? (
        <div className="card empty-note">Reja bo'sh</div>
      ) : (
        <div className="days">
          {[...byDay.entries()].map(([day, list]) => (
            <section key={day} id={day === today ? 'plan-today' : undefined} className={`day${day === today ? ' today' : ''}`} aria-label={fmtDayStr(day)}>
              <div className="day-h">
                <b>{Number(day.slice(8, 10))}</b>
                <span>{day === today ? 'bugun' : `${MONTH_NAMES[Number(day.slice(5, 7)) - 1]}, ${WEEKDAY_FULL[isoWeekday(day)]}`}</span>
                {list.some((i) => i.kind === 'mock') && <span className="pill accent">mock</span>}
              </div>
              {list.map((i) => (
                <button key={i.id} type="button" className={`plan-it${i.status === 'done' ? ' done' : ''}`} onClick={() => i.status !== 'missed' && open(i)} disabled={i.status === 'missed'}>
                  <span className={`dot${i.status === 'done' ? ' ink' : i.status === 'missed' ? ' miss' : ''}`} />
                  <span>
                    <b>{i.title}</b>
                    <small>{i.status === 'done' ? 'Bajarildi' : i.status === 'missed' ? "O'tkazib yuborilgan — keyingi kunga ko'chirildi" : `${KIND[i.kind]} · ${i.minutes} daqiqa`}</small>
                  </span>
                </button>
              ))}
            </section>
          ))}
        </div>
      )}
      {lockedFrom && locked.length > 0 && (
        <div className="lock">
          <b>Qolgan {lockedDays} kun — Pro'da</b>
          <p>{fmtDayStr(lockedFrom)} dan imtihongacha: {locked.filter((i) => i.kind === 'mock').length} ta mock va {locked.filter((i) => i.kind === 'practice').length} ta mashq.</p>
          <button type="button" className="btn btn-lime btn-sm" onClick={() => paywall('plan_locked', goal.examCode)}>Pro bilan ochish</button>
        </div>
      )}
      {toast}
    </div>
  );
}
