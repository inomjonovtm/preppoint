import { useState } from 'react';
import { Link } from 'react-router-dom';
import { addDaysStr, isoWeekday, tashkentToday, type StatsRes } from '@marra/shared';
import { api } from '../api';
import { useSession } from '../session';
import { haptic } from '../telegram';
import { BackLink, EXAM_SHORT, ErrorBox, Spinner, fmtDayStr, useBack, usePaywall, weekdayShort } from '../components/ui';
import { IcCheckDoc, IcFlame, IcTrophy } from '../components/icons';
import { CountUp, Fill } from '../components/motion';
import { useLoad } from '../hooks';

function Chart({ points, target }: { points: { value: number; date: string }[]; target: number | null }) {
  if (points.length < 2) return <div className="mut small" style={{ padding: '8px 0' }}>Grafik uchun kamida 2 ta mock yoki daraja testi kerak.</div>;
  const vals = points.map((p) => p.value).concat(target ?? []);
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  const pad = (hi - lo) * 0.15 || 1;
  const W = 600;
  const H = 180;
  const y = (v: number) => 10 + (H - 20) - ((v - (lo - pad)) / (hi + pad - (lo - pad))) * (H - 20);
  const x = (i: number) => (i / (points.length - 1)) * (W - 24) + 12;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', maxHeight: 220, display: 'block' }} role="img" aria-label="Ballar o'zgarishi">
      {target !== null && <line x1={0} x2={W} y1={y(target)} y2={y(target)} stroke="var(--dot)" strokeWidth={2} strokeDasharray="6 6" />}
      <polyline className="chart-line" pathLength={1} fill="none" stroke="var(--ink)" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" points={points.map((p, i) => `${x(i)},${y(p.value)}`).join(' ')} />
      {points.map((p, i) => <circle key={i} className="chart-dot" style={{ animationDelay: `${0.2 + (i / points.length) * 1}s` }} cx={x(i)} cy={y(p.value)} r={6} fill="var(--accent)" stroke="var(--ink)" strokeWidth={2.5} />)}
    </svg>
  );
}

/** Muzlatilgan kun belgisi: qiya chiziqlar (qor parchasi emas). */
const Hatch = () => (
  <svg viewBox="0 0 12 12" width="100%" height="100%" aria-hidden focusable="false" preserveAspectRatio="none">
    <path d="M-1 4L4 -1M-1 10L10 -1M5 13L13 5M11 13L13 11" stroke="currentColor" strokeWidth={1.6} fill="none" />
  </svg>
);

/** So'nggi 4 hafta: faol kunlar (qora), muzlatish bilan qoplangan (chiziqli), bugun — chegarali. */
function Activity({ d }: { d: StatsRes }) {
  if (!Array.isArray(d.activeDays)) return null;
  const today = tashkentToday();
  const monday = addDaysStr(today, 1 - isoWeekday(today));
  const start = addDaysStr(monday, -21);
  const days = Array.from({ length: 28 }, (_, i) => addDaysStr(start, i));
  const act = new Set(d.activeDays);
  const fr = new Set(Array.isArray(d.frozenDays) ? d.frozenDays : []);
  const freezes = typeof d.freezesLeft === 'number' ? d.freezesLeft : null;
  const activeN = days.filter((x) => act.has(x)).length;
  return (
    <div className="card act">
      <div className="act-h">
        <div className="act-streak">
          <span className="ic" aria-hidden><IcFlame /></span>
          <div>
            <b className="tnum"><CountUp value={String(d.streak)} ms={700} /></b>
            <span>kun ketma-ket</span>
          </div>
        </div>
        <span className="small mut tnum">4 haftada {activeN} kun</span>
      </div>
      <div className="act-g" role="grid" aria-label="So'nggi 4 hafta faolligi">
        {[1, 2, 3, 4, 5, 6, 7].map((w) => <span key={w} className="w" aria-hidden>{weekdayShort(w)}</span>)}
        {days.map((x) => {
          const fut = x > today;
          const a = act.has(x);
          const f = !a && fr.has(x);
          const cls = [a ? 'a' : f ? 'f' : fut ? 'fut' : '', x === today ? 't' : ''].filter(Boolean).join(' ');
          const what = a ? 'faol' : f ? 'muzlatilgan' : fut ? '' : "o'tkazib yuborilgan";
          return (
            <i key={x} role="gridcell" className={cls} aria-label={`${fmtDayStr(x)}${x === today ? ', bugun' : ''}${what ? `: ${what}` : ''}`}>
              {f && <Hatch />}
            </i>
          );
        })}
      </div>
      <div className="week-legend act-leg" aria-hidden>
        <span><i />faol kun</span>
        <span><i className="f"><Hatch /></i>muzlatilgan</span>
        <span><i className="t" />bugun</span>
      </div>
      {freezes !== null && (
        <div className={`act-freeze${freezes > 0 ? ' on' : ''}`}>
          <span className="act-fsw" aria-hidden><Hatch /></span>
          <div>
            <b>Muzlatish: {freezes > 0 ? `${freezes} ta qoldi` : 'bu hafta ishlatildi'}</b>
            <span>Bir kun o'tkazib yuborsangiz, ketma-ketlik uzilmaydi — har hafta bittadan beriladi.</span>
          </div>
        </div>
      )}
    </div>
  );
}

/** Natijalarim: Profil ichidan ochiladi (/stats). */
export function Stats() {
  const back: string | number = ((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0 ? -1 : '/profile';
  useBack(back);
  const { me, exam } = useSession();
  const paywall = usePaywall();
  const examGoals = me.goals.filter((g) => g.examCode === exam);
  const [pick, setPick] = useState<string | null>(null);
  const goal = examGoals.find((g) => g.id === pick) ?? examGoals[0] ?? me.goals[0] ?? null;
  const s = useLoad(() => api<StatsRes>(`/stats${goal ? `?goalId=${goal.id}` : ''}`), [goal?.id]);
  const label = goal ? (goal.examCode === 'milliy' ? goal.subjectTitle : EXAM_SHORT[goal.examCode]) : null;
  const d = s.data;
  const last = d && d.scores.length ? d.scores[d.scores.length - 1] : null;
  const targetLabel = goal ? (goal.examCode === 'ielts' ? goal.target.toFixed(1) : String(goal.target)) : null;
  return (
    <div className="screen no-tab st">
      <BackLink to={back} />
      <div className="page-h">
        <h1 className="page-t">Natijalarim</h1>
        {label && <span className="pill accent" style={{ fontSize: 13, padding: '6px 12px' }}>{label}</span>}
      </div>
      {examGoals.length > 1 && (
        <div className="chips" role="group" aria-label="Fan">
          {examGoals.map((g) => (
            <button key={g.id} type="button" aria-pressed={g === goal} className={`chip${g === goal ? ' on' : ''}`} onClick={() => (haptic('select'), setPick(g.id))}>{g.subjectTitle}</button>
          ))}
        </div>
      )}
      {s.error && <ErrorBox error={s.error} retry={s.reload} />}
      {!d && !s.error && <Spinner />}
      {d && (
        <div className="kpis" key={`k-${goal?.id ?? ''}`}>
          <div className="kpi">
            <span className="ic" aria-hidden><IcTrophy /></span>
            <b>{last ? <CountUp value={last.display} /> : '—'}</b>
            <span>oxirgi natija{targetLabel ? ` · maqsad ${targetLabel}` : ''}</span>
          </div>
          <div className="kpi">
            <span className="ic" aria-hidden><IcFlame /></span>
            <b><CountUp value={String(d.streak)} ms={700} /></b>
            <span>kun ketma-ket</span>
          </div>
          <div className="kpi">
            <span className="ic" aria-hidden><IcCheckDoc /></span>
            <b><CountUp value={String(d.testsDone)} ms={700} /></b>
            <span>test yechildi</span>
          </div>
        </div>
      )}
      {d && (
        <div className="stats-grid no-rise" key={`g-${goal?.id ?? ''}`}>
          <div className="stats-col st">
            <div className="card">
              <h2 className="card-t">Ballar tarixi</h2>
              {d.scores.length === 0 ? (
                <div className="stack8">
                  <div className="mut small">Hali mock yoki daraja testi natijasi yo'q. Birinchi testdan keyin ballaringiz shu yerda ko'rinadi.</div>
                  <Link to="/tests" className="btn btn-ink btn-sm" style={{ alignSelf: 'flex-start' }}>Test tanlash</Link>
                </div>
              ) : (
                <Chart points={d.scores} target={goal?.target ?? null} />
              )}
              {goal && d.scores.length >= 2 && <div className="week-legend"><span><i />natija</span><span><i className="m" />maqsad {targetLabel}</span></div>}
            </div>
            {d.scores.length > 0 && (
              <div className="card" style={{ paddingTop: 8, paddingBottom: 8 }}>
                {d.scores.slice(-6).reverse().map((p, i) => (
                  <div key={i} className="score-row">
                    <span>{fmtDayStr(p.date)} · <span className="mut">{p.kind === 'mock' ? 'mock' : 'daraja testi'}</span></span>
                    <b className="tnum">{p.display}</b>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="stats-col st">
            <Activity d={d} />
            {d.topics ? (
              <div className="card">
                <div className="between" style={{ marginBottom: 12 }}><h2 className="card-t" style={{ margin: 0 }}>Mavzular</h2><span className="small mut">zaifdan kuchliga</span></div>
                {d.topics.length === 0 && <div className="mut small">Hali ma'lumot yo'q</div>}
                {[...d.topics].sort((a, b) => a.accuracy - b.accuracy).map((t, n) => (
                  <div key={t.title} className="topic">
                    <span>{t.title}</span>
                    <b>{t.accuracy}%</b>
                    <div className="bar"><Fill pct={t.accuracy} delay={0.3 + Math.min(n, 8) * 0.05} style={{ background: t.accuracy < 50 ? 'var(--milliy)' : t.accuracy < 75 ? 'var(--ink)' : 'var(--ielts-d)' }} /></div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="lock">
                <b>Mavzular bo'yicha tahlil — Pro'da</b>
                <p>Qaysi mavzularda ko'p xato qilayotganingizni ko'ring — reja shu bo'yicha moslashadi.</p>
                <button type="button" className="btn btn-lime btn-sm" onClick={() => paywall('stats')}>Pro bilan ochish</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
