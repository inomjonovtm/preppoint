import { useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { addDaysStr, cefrLevel, cefrLevelLabel, isoWeekday, tashkentToday, type AttemptView, type ExamCode, type PlanItemView, type PlanRes, type StatsRes, type TodayGoal, type TodayRes } from '@marra/shared';
import { api } from '../api';
import { useSession } from '../session';
import { haptic } from '../telegram';
import { EXAM_SHORT, ErrorBox, SecHead, Spinner, fmtDayStr, useApiErrorHandler, usePaywall, useBack, weekdayShort } from '../components/ui';
import { CheckMark, IcGauge, IcPencil, IcRepeat, IcTimer } from '../components/icons';
import { CountUp, Fill } from '../components/motion';
import { useSwitchExam } from '../components/shell';
import { useLoad, useMedia } from '../hooks';
import { reviewMinutes, useReviewSummary } from '../components/learn';

const KIND_LABEL: Record<string, string> = { diagnostic: 'Daraja testi', mock: "To'liq mock", practice: 'Mashq', review: 'Takrorlash' };
const WEEKDAY_FULL = ['', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'];
const EXAM_LONG: Record<ExamCode, string> = { sat: 'SAT', ielts: 'IELTS', milliy: 'Milliy sertifikat', cefr: 'CEFR Multilevel' };

export const fullDay = (d: string) => `${WEEKDAY_FULL[isoWeekday(d)]}, ${fmtDayStr(d)}`;

export function KindIcon({ kind }: { kind: string }) {
  if (kind === 'mock') return <IcTimer />;
  if (kind === 'diagnostic') return <IcGauge />;
  if (kind === 'review') return <IcRepeat />;
  return <IcPencil />;
}

/** Bugungi vazifa qatori: bajarilgan — chizilgan, keyingisi — «Boshlash». */
export function TaskRow({ item, next, onOpen }: { item: PlanItemView; next?: boolean; onOpen: (i: PlanItemView) => void }) {
  const done = item.status === 'done';
  const sub = done ? `Bajarildi · ${item.minutes} daqiqa` : item.locked ? `Pro · ${item.minutes} daqiqa` : `${KIND_LABEL[item.kind] ?? 'Mashq'} · ${item.minutes} daqiqa${next ? ' · keyingisi' : ''}`;
  return (
    <button type="button" className={`task${done ? ' done' : ''}`} onClick={() => onOpen(item)}>
      <span className={`ic${item.kind === 'review' ? ' plain' : ''}`} aria-hidden>
        <KindIcon kind={item.kind} />
      </span>
      <span>
        <span className="t">{item.title}</span>
        <span className="s">{sub}</span>
      </span>
      {done ? <CheckMark on /> : item.locked ? <span className="pill ink">Pro</span> : next ? <span className="go-btn">Boshlash</span> : <CheckMark on={false} />}
    </button>
  );
}

/** Reja elementini ochish: test boshlanadi (yoki natija ko'rsatiladi); qulf bo'lsa — Pro oynasi. */
export function useOpenItem() {
  const nav = useNavigate();
  const paywall = usePaywall();
  const { handle, toast } = useApiErrorHandler();
  const [busy, setBusy] = useState(false);
  const open = async (i: PlanItemView) => {
    if (busy) return;
    haptic('tap');
    if (i.status === 'done' && i.attemptId) return nav(`/result/${i.attemptId}`);
    if (i.locked) return paywall('plan_locked');
    if (!i.testId) return nav('/tests');
    setBusy(true);
    try {
      const a = await api<AttemptView>(`/tests/${i.testId}/start`, { body: { planItemId: i.id } });
      nav(`/play/${a.id}`);
    } catch (e) {
      handle(e);
    } finally {
      setBusy(false);
    }
  };
  return { open, toast };
}

const fmtNum = (exam: ExamCode, v: number) => (exam === 'ielts' ? v.toFixed(1) : exam === 'sat' || exam === 'cefr' ? String(Math.round(v)) : String(Math.round(v * 10) / 10));

function Hero({ g, stats, plan, wide }: { g: TodayGoal; stats: StatsRes | null; plan: PlanRes | null; wide: boolean }) {
  const goal = g.goal;
  const today = tashkentToday();
  const lo = goal.examCode === 'sat' ? 400 : 0;
  const pct = goal.lastScore === null ? 0 : Math.min(100, Math.max(4, ((goal.lastScore - lo) / (goal.target - lo)) * 100));
  const cefr = goal.examCode === 'cefr';
  const targetLabel = goal.examCode === 'ielts' ? goal.target.toFixed(1) : cefr ? `${cefrLevelLabel(cefrLevel(goal.target))} · ${goal.target}` : String(goal.target);
  // CEFR: 0–75 ball yonida daraja (B1 / B2 / C1)
  const lastLevel = cefr && goal.lastScore !== null ? cefrLevel(goal.lastScore) : null;
  const pred = typeof goal.predicted === 'number' && Number.isFinite(goal.predicted) ? goal.predicted : null;
  const predLabel = pred === null ? null : goal.predictedDisplay ?? fmtNum(goal.examCode, pred);
  const predPct = pred === null ? 0 : Math.min(100, Math.max(0, ((pred - lo) / (goal.target - lo)) * 100));
  const label = goal.examCode === 'milliy' ? goal.subjectTitle : EXAM_SHORT[goal.examCode];
  const sc = stats?.scores ?? [];
  const delta = sc.length >= 2 ? sc[sc.length - 1].value - sc[0].value : null;
  const metas: { v: string; l: string }[] = [{ v: String(goal.daysLeft), l: wide ? 'kun qoldi' : 'kun' }];
  if (delta !== null) metas.push({ v: `${delta >= 0 ? '+' : '−'}${fmtNum(goal.examCode, Math.abs(delta))}`, l: wide ? (sc[0].kind === 'diagnostic' ? 'diagnostikadan beri' : 'birinchi natijadan beri') : "o'sish" });
  else metas.push({ v: fmtDayStr(goal.examDate), l: 'imtihon' });
  if (!wide && g.nextMock) metas.push({ v: g.nextMock === today ? 'Bugun' : weekdayShort(isoWeekday(g.nextMock)), l: 'mock' });
  else metas.push({ v: String(goal.minutesPerDay), l: wide ? 'daqiqa / kun' : 'daq / kun' });
  // so'nggi 14 kun: bajarilgan kunlar (oq) va bugun
  const days = Array.from({ length: 14 }, (_, i) => addDaysStr(today, i - 13));
  const doneDays = new Set((plan?.items ?? []).filter((i) => i.status === 'done').map((i) => i.date));
  return (
    <Link to={`/plan/${goal.id}`} className="hero" aria-label={`${label}: ${goal.lastScoreDisplay ? `oxirgi natija ${goal.lastScoreDisplay}` : "hali natija yo'q"}, maqsad ${targetLabel}${predLabel ? `, imtihon kuniga bashorat ${predLabel}` : ''}. Butun reja`}>
      <div className="k">{label} · oxirgi natija</div>
      <div className="score">
        {goal.lastScoreDisplay ? <b><CountUp value={goal.lastScoreDisplay} /></b> : <b className="none">Hali natija yo'q</b>}
        {lastLevel && <em className="lvl-chip">{cefrLevelLabel(lastLevel)}</em>}
        <span>{cefr && goal.lastScoreDisplay ? '75 dan · ' : ''}maqsad {targetLabel}</span>
      </div>
      <div className="htrack">
        <Fill pct={pct} delay={0.35} />
        <span className="goal" />
        {predLabel && <span className="pred" style={{ left: `${predPct}%` }} />}
      </div>
      {predLabel && (
        <div className="hpred">
          <i aria-hidden />
          {wide ? <>Bashorat: <b>{predLabel}</b> — imtihon kuni</> : <>Bashorat <b>{predLabel}</b> · imtihon kuni</>}
        </div>
      )}
      <div className="meta">
        {metas.map((m) => (
          <div key={m.l}><b>{m.v}</b>{m.l}</div>
        ))}
      </div>
      {plan && (
        <div className="blocks" aria-hidden>
          {days.map((d) => <i key={d} className={d === today ? 't' : doneDays.has(d) ? 'd' : ''} />)}
        </div>
      )}
    </Link>
  );
}

function Week({ plan, goalId }: { plan: PlanRes | null; goalId: string }) {
  const today = tashkentToday();
  const monday = addDaysStr(today, 1 - isoWeekday(today));
  const days = Array.from({ length: 7 }, (_, i) => addDaysStr(monday, i));
  const by = new Map<string, PlanItemView[]>();
  for (const i of plan?.items ?? []) if (i.date >= monday && i.date <= days[6]) by.set(i.date, [...(by.get(i.date) ?? []), i]);
  return (
    <Link to={`/plan/${goalId}`} className="card week-card" aria-label="Bu hafta — butun reja">
      <h3 className="card-t">Bu hafta</h3>
      <div className="week">
        {days.map((d, n) => {
          const list = by.get(d) ?? [];
          const done = list.length > 0 && list.every((i) => i.status === 'done');
          const mock = list.some((i) => i.kind === 'mock');
          const cls = [list.length === 0 ? 'off' : done ? 'd' : mock ? 'mock' : '', d === today ? 'today' : ''].filter(Boolean).join(' ');
          const what = list.length === 0 ? 'dam olish' : done ? 'bajarildi' : mock ? 'mock kuni' : `${list.length} ta vazifa`;
          return (
            <div key={d}>
              {weekdayShort(n + 1)}
              <b className={cls} aria-label={`${fmtDayStr(d)}${d === today ? ', bugun' : ''}: ${what}`}>{mock && !done ? 'M' : Number(d.slice(8, 10))}</b>
            </div>
          );
        })}
      </div>
      <div className="week-legend" aria-hidden><span><i />bajarildi</span><span><i className="m" />mock</span></div>
    </Link>
  );
}

function WeakTopics({ stats }: { stats: StatsRes | null }) {
  const paywall = usePaywall();
  if (!stats) return null;
  if (stats.topics === null)
    return (
      <div className="teaser">
        <b>Zaif mavzular — Pro'da</b>
        <p>Qaysi mavzularda ko'p xato qilayotganingizni ko'ring — reja shu bo'yicha moslashadi.</p>
        <button type="button" className="btn btn-lime btn-sm" onClick={() => paywall('stats')}>Pro bilan ochish</button>
      </div>
    );
  const list = [...stats.topics].sort((a, b) => a.accuracy - b.accuracy).slice(0, 4);
  return (
    <div className="card">
      <h3 className="card-t">Zaif mavzular</h3>
      {list.length === 0 && <div className="small mut">Birinchi mock yoki mashqdan so'ng shu yerda ko'rinadi.</div>}
      {list.map((t, n) => (
        <div key={t.title} className="topic">
          <span>{t.title}</span>
          <b>{t.accuracy}%</b>
          <div className="bar"><Fill pct={t.accuracy} delay={0.5 + n * 0.08} style={{ background: t.accuracy < 50 ? 'var(--milliy)' : t.accuracy < 75 ? 'var(--ink)' : 'var(--ielts-d)' }} /></div>
        </div>
      ))}
    </div>
  );
}

/** Xatolar daftari: bugun nechta savol takrorlanadi (yoki tinch holat). */
function ReviewCard({ exam, wide }: { exam: ExamCode; wide: boolean }) {
  const s = useReviewSummary();
  if (!s) return null;
  const examDue = s.byExam?.find((b) => b.examCode === exam)?.due ?? 0;
  const n = examDue || s.due;
  const to = examDue ? `/review?exam=${exam}` : '/review';
  if (!n)
    return (
      <Link to="/review" className="rv-home calm">
        <span className="ic plain" aria-hidden><IcRepeat /></span>
        <span>
          <span className="t">Bugun takrorlash yo'q</span>
          <span className="s">{s.total > 0 ? `Xatolar daftarida ${s.total} ta savol · ${s.mastered} tasi o'zlashtirilgan` : "Testdagi xatolaringiz shu yerga tushadi va vaqti kelganda qayta so'raladi"}</span>
        </span>
      </Link>
    );
  return (
    <Link to={to} className="rv-home" onClick={() => haptic('tap')}>
      <span className="ic" aria-hidden><IcRepeat /></span>
      <span>
        <span className="t">Takrorlash: {n} ta savol · ~{reviewMinutes(n)} daqiqa</span>
        <span className="s">Xatolar daftari{wide ? " — eski xatolarni mustahkamlang" : ""}</span>
      </span>
      <span className="go-btn">Boshlash</span>
    </Link>
  );
}

/** Tekin foydalanuvchi: shaxsiy reja yopiq (Pro). */
function PlanTeaser() {
  const paywall = usePaywall();
  return (
    <div className="teaser">
      <b>Shaxsiy reja — Pro'da</b>
      <p>Imtihon kunigacha har kunlik vazifalar, haftalik mock va zaif mavzular bo'yicha mashqlar. Hozircha testlarni o'zingiz tanlab yeching.</p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-lime btn-sm" onClick={() => paywall('plan_locked')}>Pro bilan ochish</button>
        <Link className="btn btn-white btn-sm" to="/tests">Testlar</Link>
      </div>
    </div>
  );
}

function NoGoal({ title, text, cta }: { title: string; text: string; cta: string }) {
  return (
    <div className="no-goal">
      <h2 className="h">{title}</h2>
      <p>{text}</p>
      <Link className="btn btn-primary" to="/onboarding">{cta}</Link>
    </div>
  );
}

export function Home() {
  useBack(null);
  const { me, exam } = useSession();
  const wide = useMedia('(min-width: 1024px)');
  const s = useLoad(() => api<TodayRes>('/today'), []);
  const { open, toast } = useOpenItem();
  const sw = useSwitchExam();
  const today = tashkentToday();
  const [pick, setPick] = useState<string | null>(null);
  const examGoals = (s.data?.goals ?? []).filter((g) => g.goal.examCode === exam);
  const cur = examGoals.find((g) => g.goal.id === pick) ?? examGoals[0] ?? null;
  const goalId = cur?.goal.id ?? null;
  const plan = useLoad(() => (goalId ? api<PlanRes>(`/plan?goalId=${goalId}`) : Promise.resolve(null)), [goalId]);
  const stats = useLoad(() => (goalId ? api<StatsRes>(`/stats?goalId=${goalId}`) : Promise.resolve(null)), [goalId]);
  const planData = plan.data && plan.data.goal.id === goalId ? plan.data : null;
  const hasGoals = me.goals.length > 0;

  const items = cur ? [...cur.items].sort((a, b) => Number(a.status === 'done') - Number(b.status === 'done')) : [];
  const nextTodo = items.find((i) => i.status === 'todo' && !i.locked) ?? null;

  let body: ReactNode = null;
  if (s.error) body = <ErrorBox error={s.error} retry={s.reload} />;
  else if (!s.data) body = <Spinner />;
  else if (!s.data.goals.length) body = <NoGoal title="Reja yo'q" text="Imtihon va sanani tanlang — 2 daqiqada reja tuzamiz." cta="Reja tuzish" />;
  else if (!cur) body = <NoGoal title={`${EXAM_LONG[exam]} uchun maqsad yo'q`} text="Maqsad va imtihon sanasini kiriting — shu imtihon bo'yicha kunlik reja tuziladi." cta="Maqsad qo'shish" />;
  else
    body = (
      <div className="home-grid no-rise" key={cur.goal.id}>
        <div className="home-col st">
          <Hero g={cur} stats={stats.data} plan={planData} wide={wide} />
          <SecHead title={wide ? 'Bugungi vazifalar' : 'Bugun'}>
            <Link to={`/plan/${cur.goal.id}`}>Butun reja</Link>
          </SecHead>
          {cur.locked ? (
            <PlanTeaser />
          ) : items.length === 0 ? (
            <div className="card mut">Bugun reja bo'yicha vazifa yo'q. Dam oling yoki <Link to="/tests">mashq qiling</Link>.</div>
          ) : (
            <div className="tasks">
              {items.map((i) => <TaskRow key={i.id} item={i} next={i === nextTodo} onOpen={open} />)}
            </div>
          )}
        </div>
        <div className="home-col st">
          <ReviewCard exam={exam} wide={wide} />
          <Week plan={planData} goalId={cur.goal.id} />
          {cur.nextMock && (
            <div className="next-mock">
              <div>
                <span>Keyingi mock</span>
                <b>{cur.nextMock === today ? 'Bugun' : <>{fullDay(cur.nextMock).split(', ')[0]}, <span style={{ whiteSpace: 'nowrap' }}>{fmtDayStr(cur.nextMock)}</span></>}</b>
              </div>
              <Link to={`/plan/${cur.goal.id}`} className="btn btn-ink btn-sm">Ko'rish</Link>
            </div>
          )}
          <WeakTopics stats={stats.data} />
        </div>
      </div>
    );

  return (
    <div className="screen home st">
      <div className="page-h">
        <h1 className="page-t">
          <small>{fullDay(today)}</small>
          Salom, {me.firstName ?? "do'stim"}
        </h1>
        {cur && (
          <div className="home-actions">
            <Link className="btn btn-white btn-sm" to="/tests">Test tanlash</Link>
            {nextTodo && <button type="button" className="btn btn-accent btn-sm" onClick={() => open(nextTodo)}>Bugungi rejani boshlash</button>}
          </div>
        )}
      </div>
      {hasGoals && (
        <div className="chips exam-chips" role="group" aria-label="Imtihon">
          {(['sat', 'ielts', 'milliy', 'cefr'] as ExamCode[]).map((e) => (
            <button key={e} type="button" aria-pressed={exam === e} className={`chip ${e}${exam === e ? ' on' : ''}`} onClick={() => sw(e)}>
              {EXAM_SHORT[e]}
            </button>
          ))}
        </div>
      )}
      {examGoals.length > 1 && (
        <div className="chips" role="group" aria-label="Fan">
          {examGoals.map((g) => (
            <button key={g.goal.id} type="button" aria-pressed={g === cur} className={`chip${g === cur ? ' on' : ''}`} onClick={() => (haptic('select'), setPick(g.goal.id))}>
              {g.goal.subjectTitle}
            </button>
          ))}
        </div>
      )}
      {body}
      {toast}
    </div>
  );
}

export { KIND_LABEL };
