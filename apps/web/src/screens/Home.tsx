/**
 * Bugun: salomlashish, bitta katta «keyingi qadam» kartasi (holatga qarab), bugungi vazifalar ro'yxati va 3 ta raqam.
 * Holatlar: maqsad yo'q → yo'nalish tanlash; tekin, daraja testi yechilmagan → bepul daraja testi; tekin, yechilgan →
 * natija va reja (Pro); Pro, reja bor → keyingi vazifa; hammasi bajarilgan → tinch karta va «Qo'shimcha mashq».
 */
import { useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { cefrLevel, cefrLevelLabel, isoWeekday, meHasExamPro, tashkentToday, type AttemptView, type ExamCode, type GoalSummary, type PlanItemView, type PlanReason, type PlanRes, type StatsRes, type TestCard, type TodayGoal, type TodayRes, type VocabSummary } from '@marra/shared';
import { api } from '../api';
import { useSession } from '../session';
import { haptic } from '../telegram';
import { EXAM_SHORT, ErrorBox, ListRow, Spinner, fmtDayStr, levelName, useApiErrorHandler, usePaywall, useBack } from '../components/ui';
import { CheckMark, IcGauge, IcPencil, IcRepeat, IcTimer } from '../components/icons';
import { useLoad } from '../hooks';
import { reviewMinutes, useReviewSummary } from '../components/learn';
import './coach.css';

const PACE_LABEL: Record<'ahead' | 'on_track' | 'behind', string> = { ahead: 'Oldinda', on_track: 'Rejada', behind: 'Orqada' };

/** Vazifa sababi (AI reja) — qisqa yorliq. */
function reasonLabel(r: PlanReason): string | null {
  switch (r.code) {
    case 'weak':
      return r.pct !== undefined ? `Zaif mavzu: ${r.pct}%` : 'Zaif mavzu';
    case 'stretch':
      return 'Kuchli: qiyinlik oshdi';
    case 'due':
      return 'Takrorlash vaqti';
    case 'quota':
      return 'Haftalik mashq';
    default:
      return null;
  }
}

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
  return { open, toast, busy };
}

/** Maqsad testlari so'rovi (imtihon + Milliy fani + IELTS turi) — onboarding bilan bir xil. */
const testsQuery = (g: GoalSummary) => {
  const q = new URLSearchParams({ exam: g.examCode });
  if (g.subjectSlug) q.set('subject', g.subjectSlug);
  if (g.examCode === 'ielts' && (g.variant === 'academic' || g.variant === 'general')) q.set('variant', g.variant);
  return `/tests?${q.toString()}`;
};

const goalLabel = (g: GoalSummary) => (g.examCode === 'milliy' ? g.subjectTitle : EXAM_SHORT[g.examCode]);
const targetLabel = (g: GoalSummary) => (g.examCode === 'ielts' ? g.target.toFixed(1) : g.examCode === 'cefr' ? cefrLevelLabel(cefrLevel(g.target)) : String(g.target));

function DoneIcon() {
  return (
    <span className="s-done-ic" aria-hidden>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 12l5 5 9-10" />
      </svg>
    </span>
  );
}

export function Home() {
  useBack(null);
  const nav = useNavigate();
  const { me, exam, setExam } = useSession();
  const s = useLoad(() => api<TodayRes>('/today'), []);
  const { open, toast, busy } = useOpenItem();
  const err = useApiErrorHandler();
  const review = useReviewSummary();
  const today = tashkentToday();
  const [pick, setPick] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  const examGoals = (s.data?.goals ?? []).filter((g) => g.goal.examCode === exam);
  const cur: TodayGoal | null = examGoals.find((g) => g.goal.id === pick) ?? examGoals[0] ?? null;
  const goal = cur?.goal ?? null;
  const goalId = goal?.id ?? null;
  const tq = goal ? testsQuery(goal) : null;
  const tests = useLoad(() => (tq ? api<TestCard[]>(tq) : Promise.resolve(null)), [tq]);
  const stats = useLoad(() => (goalId ? api<StatsRes>(`/stats?goalId=${goalId}`) : Promise.resolve(null)), [goalId]);
  const vocab = useLoad(() => api<VocabSummary>('/vocab/summary').catch(() => null), []);

  const items = cur && !cur.locked ? cur.items : [];
  const nextTodo = items.find((i) => i.status === 'todo' && !i.locked) ?? null;
  const testById = new Map((tests.data ?? []).map((t) => [t.id, t]));
  const diag = (tests.data ?? []).find((t) => t.kind === 'diagnostic' && !t.locked) ?? null;
  const reviewDue = review ? review.byExam?.find((b) => b.examCode === exam)?.due ?? 0 : 0;

  /** Daraja testi: Pro — reja elementidan, aks holda imtihon testlari ichidan (onboarding mantiqi). */
  const startDiagnostic = async () => {
    if (!goal || starting) return;
    haptic('tap');
    setStarting(true);
    try {
      let planItemId: string | undefined;
      let testId: string | null = null;
      // shu maqsad imtihoni uchun Pro (umumiy Pro yoki imtihon Pro'si)
      if (meHasExamPro(me, goal.examCode)) {
        const plan = await api<PlanRes>(`/plan?goalId=${goal.id}`).catch(() => null);
        const item = plan && !plan.locked ? plan.items.find((i) => i.kind === 'diagnostic' && i.status === 'todo' && i.testId) : null;
        if (item?.testId) {
          planItemId = item.id;
          testId = item.testId;
        }
      }
      if (!testId) {
        const list = tests.data ?? (await api<TestCard[]>(testsQuery(goal)));
        const t = list.find((x) => x.kind === 'diagnostic' && !x.locked);
        if (!t) return nav('/tests');
        if (t.inProgressAttemptId) return nav(`/play/${t.inProgressAttemptId}`);
        testId = t.id;
      }
      const a = await api<AttemptView>(`/tests/${testId}/start`, { body: planItemId ? { planItemId } : {} });
      nav(`/play/${a.id}`);
    } catch (e) {
      err.handle(e);
    } finally {
      setStarting(false);
    }
  };

  // ── Asosiy karta: har holatda bitta asosiy harakat ──
  let card: ReactNode = null;
  if (s.data && !s.data.goals.length) {
    card = (
      <div className="s-next">
        <small>Boshlash uchun</small>
        <h2>Yo'nalish tanlang</h2>
        <p>SAT, IELTS yoki CEFR — maqsad ball va imtihon sanasini kiriting. 2 daqiqa.</p>
        <Link className="btn" to="/onboarding" onClick={() => haptic('tap')}>Yo'nalish tanlash</Link>
      </div>
    );
  } else if (s.data && !cur) {
    card = (
      <div className="s-next calm">
        <small>{EXAM_LONG[exam]}</small>
        <h2>Bu imtihon uchun maqsad yo'q</h2>
        <p>Maqsad va imtihon sanasini kiriting — shu imtihon bo'yicha kunlik reja tuziladi.</p>
        <Link className="btn" to="/onboarding" onClick={() => haptic('tap')}>Maqsad qo'shish</Link>
      </div>
    );
  } else if (cur && goal && cur.locked) {
    // tekin foydalanuvchi: daraja testi → natija va reja (Pro)
    if (!tests.data && !tests.error) card = <div className="s-next calm" aria-busy><Spinner /></div>;
    else if (diag && diag.lastAttemptId)
      card = (
        <div className="s-next dark">
          <small>Daraja testi yechildi</small>
          <h2>Natijangiz va shaxsiy rejangiz tayyor</h2>
          <p>Ballingiz, mavzular bo'yicha darajangiz va har kecha natijangizga qarab yangilanadigan kunlik reja Pro bilan ochiladi.</p>
          <Link className="btn" to={`/unlock/${goal.id}`} onClick={() => haptic('tap')}>Natija va rejani ochish</Link>
        </div>
      );
    else if (diag)
      card = (
        <div className="s-next">
          <small>Bepul · {diag.minutes} daqiqa{diag.questionCount ? ` · ${diag.questionCount} savol` : ''}</small>
          <h2>Bepul daraja testi</h2>
          <p>Qaysi mavzular kuchli, qaysilari zaif — bilib olamiz va reja shunga moslashadi.</p>
          <button type="button" className="btn" disabled={starting} onClick={startDiagnostic}>{diag.inProgressAttemptId ? 'Davom etish' : 'Boshlash'}</button>
        </div>
      );
    else
      card = (
        <div className="s-next">
          <small>{goalLabel(goal)}</small>
          <h2>Bugun mavzular bo'yicha mashq qiling</h2>
          <p>O'zingizga mos darajadagi mashqni tanlang.</p>
          <Link className="btn" to="/tests" onClick={() => haptic('tap')}>Testlarni ochish</Link>
        </div>
      );
  } else if (cur && goal && nextTodo) {
    const left = items.filter((i) => i.status !== 'done');
    const mins = left.reduce((a, i) => a + i.minutes, 0);
    const t = nextTodo.testId ? testById.get(nextTodo.testId) : undefined;
    const isDiag = nextTodo.kind === 'diagnostic';
    const detail = isDiag
      ? `${nextTodo.minutes} daqiqa · bepul`
      : [t?.questionCount ? `${t.questionCount} savol` : `${nextTodo.minutes} daqiqa`, t?.level ? `${levelName(t.level, goal.examCode).toLowerCase()} daraja` : KIND_LABEL[nextTodo.kind]].filter(Boolean).join(' · ');
    card = (
      <div className="s-next">
        <small>Bugungi reja · {left.length} vazifa · {mins} daq</small>
        <h2>{nextTodo.title}</h2>
        <p>{detail}</p>
        <button type="button" className="btn" disabled={busy || starting} onClick={() => (isDiag ? startDiagnostic() : open(nextTodo))}>
          {t?.inProgressAttemptId ? 'Davom etish' : 'Boshlash'}
        </button>
      </div>
    );
  } else if (cur && goal) {
    const rest = items.length === 0;
    card = (
      <div className="s-next calm">
        <DoneIcon />
        <h2>{rest ? 'Bugun dam olish kuni' : 'Bugungi reja bajarildi'}</h2>
        <p>{rest ? 'Rejada bugun vazifa yo\'q. Xohlasangiz, qisqa mashq qiling.' : "Zo'r! Ertangi vazifalar ertalab tayyor bo'ladi."}</p>
        <Link className="btn" to="/tests" onClick={() => haptic('tap')}>Qo'shimcha mashq</Link>
        <Link className="s-sub-btn" to={`/plan/${goal.id}`}>Butun reja</Link>
      </div>
    );
  }

  // ── Bugungi vazifalar: ixcham qatorlar, bajarilgani chizilgan ──
  const rows: ReactNode[] = [];
  if (cur && goal) {
    for (const i of items) {
      const done = i.status === 'done';
      const t = i.testId ? testById.get(i.testId) : undefined;
      const base = done ? 'bajarildi' : i.locked ? `Pro · ${i.minutes} daqiqa` : `${i.minutes} daqiqa${i.kind === 'practice' && t?.questionCount ? ` · ${t.questionCount} savol` : ''}`;
      const why = !done && i.reason ? reasonLabel(i.reason) : null;
      const sub = why ? (
        <>
          {base}
          <span className={`co-reason ${i.reason!.code}`}>{why}</span>
        </>
      ) : (
        base
      );
      rows.push(
        <ListRow
          key={i.id}
          title={i.title}
          sub={sub}
          done={done}
          end={done ? <CheckMark on /> : i.locked ? <span className="pill ink">Pro</span> : undefined}
          onClick={() => (i.kind === 'diagnostic' && !done ? startDiagnostic() : open(i))}
        />,
      );
    }
    const planHasReview = items.some((i) => i.kind === 'review' && i.status === 'todo');
    if (reviewDue > 0 && !planHasReview) rows.push(<ListRow key="rv" to={`/review?exam=${exam}`} title={`Takrorlash · ${reviewDue} ta xato`} sub={`~${reviewMinutes(reviewDue)} daqiqa`} />);
    if (exam !== 'milliy' && vocab.data) {
      const v = vocab.data;
      const vDone = v.today >= v.goal;
      rows.push(<ListRow key="vc" to="/vocab" title={`Lug'at · ${v.goal} so'z`} sub={vDone ? 'bajarildi' : v.today ? `${v.goal - v.today} ta so'z qoldi` : '~10 daqiqa'} done={vDone} end={vDone ? <CheckMark on /> : undefined} />);
    }
  }

  // ── AI murabbiy: matn va reja sur'ati (Pro) ──
  const coach = cur && goal && !cur.locked && cur.coach ? (
    <div className="co-card" role="note" aria-label="Murabbiy">
      <span className="co-who">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M12 3l2.2 5.6L20 10l-5.8 1.4L12 17l-2.2-5.6L4 10l5.8-1.4z" />
        </svg>
        Murabbiy
      </span>
      <p>{cur.coach.text}</p>
    </div>
  ) : null;
  const pace = cur && goal && !cur.locked ? cur.pace : null;

  // ── Uchta raqam ──
  const mini = pace && goal ? (
    <div className="co-stats" aria-label="Reja sur'ati">
      <div>
        <span>Reja bajarilishi</span>
        <b className="tnum">{pace.donePct}%</b>
      </div>
      <div>
        <span>Sur'at</span>
        <b className={pace.status === 'behind' ? 'behind' : undefined}>{PACE_LABEL[pace.status]}</b>
      </div>
      <div>
        <span>Bashorat</span>
        <b className="tnum">{goal.predictedDisplay ?? '—'}</b>
        <span>maqsad {targetLabel(goal)}</span>
      </div>
    </div>
  ) : goal ? (
    <div className="s-mini" aria-label="Qisqa ko'rsatkichlar">
      <div>
        <b className="tnum">{goal.lastScoreDisplay ?? '—'}</b>
        <span>maqsad {targetLabel(goal)}</span>
      </div>
      <div>
        <b className="tnum">{goal.daysLeft}</b>
        <span>kun qoldi</span>
      </div>
      <div>
        <b className="tnum">{stats.data ? stats.data.streak : '—'}</b>
        <span>kun ketma-ket</span>
      </div>
    </div>
  ) : null;

  const goals = s.data?.goals ?? [];
  return (
    <div className="screen st s-wide">
      <div className="page-h">
        <h1 className="page-t">
          <small>{fullDay(today)}</small>
          Salom, {me.firstName ?? "do'stim"}
        </h1>
      </div>
      {goals.length > 1 && (
        <div className="s-switch" role="group" aria-label="Maqsad">
          {goals.map((g) => {
            const on = cur?.goal.id === g.goal.id;
            return (
              <button key={g.goal.id} type="button" aria-pressed={on} onClick={() => (haptic('select'), setExam(g.goal.examCode), setPick(g.goal.id))}>
                <i className={g.goal.examCode} aria-hidden />
                {goalLabel(g.goal)}
              </button>
            );
          })}
        </div>
      )}
      {s.error && <ErrorBox error={s.error} retry={s.reload} />}
      {!s.data && !s.error && <Spinner />}
      {s.data && (
        <div className="s-home no-rise" key={goalId ?? 'none'}>
          <div className="s-col st">
            {coach}
            {card}
            {rows.length > 0 && (
              <div className="s-lh">
                <h2>Bugungi vazifalar</h2>
                {goal && !cur?.locked && nextTodo && <Link to={`/plan/${goal.id}`}>Butun reja</Link>}
              </div>
            )}
            {rows.length > 0 && <div className="s-list">{rows}</div>}
          </div>
          {(mini || pace) && (
            <div className="s-col st">
              {mini}
              {pace && goal && (
                <Link className="co-why" to={`/progress/${goal.id}`} onClick={() => haptic('tap')}>
                  <span>
                    <b>Nega aynan shu?</b>
                    <span>Mavzular bo'yicha darajangiz va bu hafta rejada nima o'zgardi</span>
                  </span>
                  <span className="s-chev" aria-hidden>›</span>
                </Link>
              )}
            </div>
          )}
        </div>
      )}
      {toast}
      {err.toast}
    </div>
  );
}

export { KIND_LABEL };
