/**
 * Birinchi kirish: bitta yo'nalish (imtihon yoki fan) → maqsad → sana → jadval → o'quv markazi → bepul daraja testi.
 * Test bepul; natija va shaxsiy reja — Pro. Ikkinchi yo'nalish faqat Pro (tekin foydalanuvchiga qulf oynasi).
 */
import { useEffect, useMemo, useState } from 'react';
import { LogoMark } from '../../components/logo';
import { useNavigate } from 'react-router-dom';
import {
  DEFAULT_MILLIY_GRADES,
  addDaysStr,
  cefrLevelTarget,
  diffDays,
  isoWeekday,
  tashkentToday,
  type AttemptView,
  type CreateGoalsReq,
  type CreateGoalsRes,
  type ExamCode,
  type CenterMeRes,
  type ExamDateView,
  type PlanRes,
  type GoalSummary,
  type SubjectView,
  type TestCard,
} from '@marra/shared';
import { api, ApiError } from '../../api';
import { useSession } from '../../session';
import { backButton, haptic } from '../../telegram';
import { MONTH_NAMES, Spinner, fmtDayStr, useApiErrorHandler, usePaywall, weekdayShort } from '../../components/ui';
import { Calendar, Sheet, Slider, TimeField } from '../../components/controls';
import { CenterFields, centerDraftOk, joinCenter, useCenterDraft } from '../../components/center';
import './onboarding.css';

type CefrTarget = 'B1' | 'B2' | 'C1';
type Minutes = 20 | 40 | 60 | 90;
type StepId = 'exam' | 'branch' | 'target' | 'date' | 'time' | 'center' | 'placement';
interface Draft {
  exam: ExamCode | null;
  subject: string | null;
  variant: 'academic' | 'general';
  target: number | CefrTarget | null;
  examDate: string | null;
  minutes: Minutes;
  days: number[];
  reminder: string;
  inCenter: boolean | null;
}
/** Daraja testi: reja elementidan (Pro) yoki testlar ro'yxatidan (tekin — reja yopiq). */
interface Diag {
  testId: string;
  planItemId?: string;
  minutes: number;
  questions: number | null;
  resume: string | null;
}

const EXAM_BLOCKS: { code: ExamCode; title: string; sub: string; cap: string }[] = [
  { code: 'sat', title: 'SAT', sub: 'Math · Reading & Writing', cap: '1600 gacha' },
  { code: 'ielts', title: 'IELTS', sub: 'Academic yoki General Training', cap: '9.0 gacha' },
  { code: 'milliy', title: 'Milliy sertifikat', sub: 'Matematika, ona tili, tarix va boshqalar', cap: '75 ball' },
  { code: 'cefr', title: 'CEFR Multilevel', sub: 'Ingliz tili milliy sertifikati · B1, B2, C1', cap: '75 ball' },
];
const EXAM_NAME: Record<string, string> = { sat: 'SAT', ielts: 'IELTS', milliy: 'Milliy sertifikat', cefr: 'CEFR Multilevel' };
const GRADE_HINT: Record<string, string> = { 'A+': '70 balldan yuqori · grant uchun', A: '65–69,9 ball', 'B+': '60–64,9 ball', B: '55–59,9 ball', 'C+': '50–54,9 ball' };
const CEFR_TARGETS: { level: CefrTarget; range: string; hint: string }[] = [
  { level: 'B1', range: '38–50 ball', hint: "O'rta daraja" },
  { level: 'B2', range: '51–64 ball', hint: "O'rtadan yuqori" },
  { level: 'C1', range: '65–75 ball', hint: 'Yuqori daraja' },
];
const PACE: { m: Minutes; t: string }[] = [
  { m: 20, t: 'Yengil' },
  { m: 40, t: "Me'yorida" },
  { m: 60, t: 'Jadal' },
  { m: 90, t: 'Maksimal' },
];
const WEEKDAY_FULL = ['', 'dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba', 'yakshanba'];
const longDay = (d: string) => `${Number(d.slice(8, 10))}-${MONTH_NAMES[Number(d.slice(5, 7)) - 1]}, ${WEEKDAY_FULL[isoWeekday(d)]}`;

function IcBack() {
  return (
    <svg width="9" height="16" viewBox="0 0 8 14" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false">
      <path d="M7 1L1 7l6 6" />
    </svg>
  );
}
function IcArrow() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

/** Daraja testini topish: Pro — reja elementidan, aks holda imtihon/fan testlari ichidan. */
async function findDiagnostic(goal: GoalSummary): Promise<{ diag: Diag | null; plan: PlanRes | null }> {
  let plan: PlanRes | null = null;
  try {
    plan = await api<PlanRes>(`/plan?goalId=${goal.id}`);
    const item = plan.locked ? null : plan.items.find((i) => i.kind === 'diagnostic' && i.status === 'todo' && i.testId);
    if (item?.testId) return { diag: { testId: item.testId, planItemId: item.id, minutes: item.minutes, questions: null, resume: null }, plan };
  } catch {
    plan = null;
  }
  const q = new URLSearchParams({ exam: goal.examCode });
  if (goal.subjectSlug) q.set('subject', goal.subjectSlug);
  if (goal.examCode === 'ielts' && (goal.variant === 'academic' || goal.variant === 'general')) q.set('variant', goal.variant);
  const tests = await api<TestCard[]>(`/tests?${q.toString()}`);
  const t = tests.find((x) => x.kind === 'diagnostic' && !x.locked);
  return { diag: t ? { testId: t.id, minutes: t.minutes, questions: t.questionCount || null, resume: t.inProgressAttemptId } : null, plan };
}

export function Onboarding() {
  const nav = useNavigate();
  const { me, refresh, setExam } = useSession();
  const paywall = usePaywall();
  const { handle, toast, show } = useApiErrorHandler();
  // yangi yo'nalish — faqat Pro (sahifaga to'g'ridan-to'g'ri kirilsa ham); kirishdagi holat bo'yicha
  const [gated] = useState(() => me.goals.length > 0 && !me.isPro);
  const [first] = useState(() => !me.onboarded);
  const [step, setStep] = useState<StepId>('exam');
  const [d, setD] = useState<Draft>({ exam: null, subject: null, variant: 'academic', target: null, examDate: null, minutes: 40, days: [1, 2, 3, 4, 5, 6], reminder: '19:00', inCenter: null });
  const [center, setCenter] = useCenterDraft();
  const [centerMe, setCenterMe] = useState<CenterMeRes | 'none' | null>(null);
  const [joined, setJoined] = useState<string | null>(null);
  const [subjects, setSubjects] = useState<SubjectView[] | null>(null);
  const [dates, setDates] = useState<ExamDateView[]>([]);
  const [calOpen, setCalOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [goal, setGoal] = useState<GoalSummary | null>(null);
  const [diag, setDiag] = useState<Diag | null | 'loading'>('loading');
  const [plan, setPlan] = useState<PlanRes | null>(null);
  const today = tashkentToday();
  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));

  useEffect(() => {
    if (!gated) return;
    paywall('direction_pro');
    nav('/', { replace: true });
  }, [gated, paywall, nav]);
  useEffect(() => {
    if (d.exam) document.documentElement.dataset.exam = d.exam;
  }, [d.exam]);
  useEffect(() => {
    if (d.exam === 'milliy' && !subjects) api<SubjectView[]>('/subjects?exam=milliy').then(setSubjects).catch(handle);
  }, [d.exam, subjects, handle]);
  useEffect(() => {
    if (!d.exam) return;
    const q = new URLSearchParams({ exam: d.exam });
    if (d.exam === 'milliy' && d.subject) q.set('subject', d.subject);
    api<ExamDateView[]>(`/exam-dates?${q.toString()}`).then(setDates).catch(() => setDates([]));
  }, [d.exam, d.subject]);
  // markaz qadami faqat birinchi kirishda va a'zolik bo'lmasa
  useEffect(() => {
    if (!first) return;
    api<CenterMeRes>('/center/me')
      .then(setCenterMe)
      .catch(() => setCenterMe('none'));
  }, [first]);
  const member = centerMe && centerMe !== 'none' && centerMe.membership && (centerMe.membership.status === 'pending' || centerMe.membership.status === 'approved');
  const centerStep = first && centerMe !== 'none' && !member;

  const steps: StepId[] = ['exam', ...(d.exam === 'milliy' || d.exam === 'ielts' ? (['branch'] as StepId[]) : []), 'target', 'date', 'time', ...(centerStep ? (['center'] as StepId[]) : []), 'placement'];
  const idx = Math.max(0, steps.indexOf(step));
  const next = () => setStep(steps[Math.min(steps.length - 1, idx + 1)]);
  const prev = () => setStep(steps[Math.max(0, idx - 1)]);
  const canBack = idx > 0 && step !== 'placement';
  useEffect(() => backButton(canBack ? prev : step === 'exam' && me.onboarded ? () => nav(-1) : null));
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);

  const marks = useMemo(() => new Map(dates.map((x) => [x.date, x.note || 'Rasmiy sana'])), [dates]);
  const official = useMemo(
    () =>
      dates
        .filter((x) => x.date > today && x.date <= addDaysStr(today, 400))
        .sort((a, b) => (a.date < b.date ? -1 : 1))
        .slice(0, 4),
    [dates, today],
  );

  const pickExam = (code: ExamCode) => {
    haptic('tap');
    set({ exam: code, target: code === 'sat' ? 1400 : null, subject: null, examDate: null });
    setStep(code === 'milliy' || code === 'ielts' ? 'branch' : 'target');
  };

  const create = async () => {
    if (!d.exam || d.target === null || !d.examDate) return;
    setBusy(true);
    try {
      if (centerStep && d.inCenter && centerDraftOk(center) && !joined) {
        await joinCenter(center);
        setJoined(center.center?.name ?? null);
      }
      const body: CreateGoalsReq = {
        examCode: d.exam,
        subjectSlugs: d.exam === 'milliy' && d.subject ? [d.subject] : undefined,
        variant: d.exam === 'ielts' ? d.variant : undefined,
        target: d.target,
        examDate: d.examDate,
        minutesPerDay: d.minutes,
        studyDays: d.days,
        reminderAt: d.reminder,
        baseline: { type: 'unknown' },
      };
      const r = await api<CreateGoalsRes>('/goals', { body });
      const g = r.goals[0];
      setGoal(g);
      setExam(d.exam);
      haptic('success');
      setDiag('loading');
      setStep('placement');
      void refresh().catch(() => undefined);
      findDiagnostic(g)
        .then((x) => (setDiag(x.diag), setPlan(x.plan)))
        .catch(() => setDiag(null));
    } catch (e) {
      // Milliy «Ingliz tili» → CEFR Multilevel
      if (e instanceof ApiError && e.code === 'subject_hidden') {
        const to = (e.details as { steerTo?: ExamCode } | undefined)?.steerTo;
        if (to === 'cefr') {
          set({ exam: 'cefr', subject: null, target: null });
          setStep('target');
        }
        show(e.message);
      } else handle(e);
    } finally {
      setBusy(false);
    }
  };

  const startPlacement = async () => {
    if (!diag || diag === 'loading') return;
    if (diag.resume) return nav(`/play/${diag.resume}`, { replace: true });
    setBusy(true);
    try {
      const a = await api<AttemptView>(`/tests/${diag.testId}/start`, { body: diag.planItemId ? { planItemId: diag.planItemId } : {} });
      nav(`/play/${a.id}`, { replace: true });
    } catch (e) {
      handle(e);
      setBusy(false);
    }
  };

  if (gated) return null;

  const examName = d.exam ? EXAM_NAME[d.exam] : '';
  const subjectTitle = d.exam === 'milliy' ? subjects?.find((s) => s.slug === d.subject)?.title : null;
  const lastData: StepId = centerStep ? 'center' : 'time';
  const goNext = (ok: boolean) => (
    <div className="ob-foot">
      <button type="button" className="btn btn-ink btn-block ob-cta" disabled={!ok || busy} onClick={step === lastData ? create : next}>
        {busy ? 'Saqlanmoqda…' : 'Davom etish'}
        {!busy && <IcArrow />}
      </button>
    </div>
  );

  return (
    <div className={`screen no-tab ob ob-s-${step}`}>
      <div className="ob-top">
        {canBack ? (
          <button type="button" className="ob-back" onClick={() => (haptic('select'), prev())} aria-label="Oldingi qadam"><IcBack /></button>
        ) : step === 'exam' && me.onboarded ? (
          <button type="button" className="ob-back" onClick={() => nav(-1)} aria-label="Orqaga"><IcBack /></button>
        ) : (
          <span className="ob-logo" aria-hidden><LogoMark size={30} /></span>
        )}
        <div className="ob-prog" role="progressbar" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={idx + 1} aria-label={`${idx + 1}-qadam, jami ${steps.length}`}>
          {steps.map((s, i) => <i key={s} className={i < idx ? 'd' : i === idx ? 'c' : ''} />)}
        </div>
        <span className="ob-count tnum">{idx + 1}/{steps.length}</span>
      </div>

      <div key={step} className="ob-body">
        {step === 'exam' && (
          <>
            <header className="ob-h">
              {first && <small>Salom, {me.firstName ?? "do'stim"}</small>}
              <h1>Qaysi imtihonga tayyorlanasiz?</h1>
              <p>Bitta yo'nalishni tanlang. Keyin bepul daraja testi bilan hozirgi darajangizni aniqlaymiz.</p>
            </header>
            <div className="ob-bento">
              {EXAM_BLOCKS.map((b) => (
                <button key={b.code} type="button" className={`ob-ex ${b.code}${d.exam === b.code ? ' on' : ''}`} onClick={() => pickExam(b.code)}>
                  <span className="cap">{b.cap}</span>
                  <span className="t">{b.title}</span>
                  <span className="s">{b.sub}</span>
                </button>
              ))}
            </div>
            {!first && me.goals.length > 0 && <p className="ob-fine">Har bir yo'nalishga alohida daraja testi va reja tuziladi.</p>}
          </>
        )}

        {step === 'branch' && d.exam === 'milliy' && (
          <>
            <header className="ob-h">
              <small>Milliy sertifikat</small>
              <h1>Qaysi fandan?</h1>
              <p>{me.isPro ? "Bitta fanni tanlang — boshqasini keyin qo'shasiz." : "Bitta fanni tanlang. Boshqa fanlarni keyin Pro bilan qo'shish mumkin."}</p>
            </header>
            {!subjects ? (
              <Spinner />
            ) : (
              <>
                <div className="ob-subj" role="radiogroup" aria-label="Fan">
                  {subjects
                    .filter((s) => !s.hidden)
                    .map((s) => (
                      <button key={s.slug} type="button" role="radio" aria-checked={d.subject === s.slug} className={`ob-sub${d.subject === s.slug ? ' on' : ''}`} onClick={() => (haptic('select'), set({ subject: s.slug, examDate: null }))}>
                        <b>{s.title}</b>
                        <small>{s.testCount ? `${s.testCount} ta test` : 'Testlar tayyorlanmoqda'}</small>
                      </button>
                    ))}
                </div>
                {subjects
                  .filter((s) => s.hidden && s.steerTo === 'cefr')
                  .map((s) => (
                    <button key={s.slug} type="button" className="ob-steer" onClick={() => pickExam('cefr')}>
                      <span>
                        <b>{s.title}?</b>
                        <small>Chet tili milliy sertifikati endi CEFR Multilevel imtihoni orqali olinadi.</small>
                      </span>
                      <span className="go">CEFR'ga o'tish<IcArrow /></span>
                    </button>
                  ))}
              </>
            )}
            {goNext(!!d.subject)}
          </>
        )}

        {step === 'branch' && d.exam === 'ielts' && (
          <>
            <header className="ob-h">
              <small>IELTS</small>
              <h1>Qaysi modul?</h1>
              <p>Reading va Writing topshiriqlari modulga qarab farq qiladi.</p>
            </header>
            <div className="stack8" role="radiogroup" aria-label="IELTS moduli">
              {(['academic', 'general'] as const).map((v) => (
                <button key={v} type="button" role="radio" aria-checked={d.variant === v} className={`opt${d.variant === v ? ' on' : ''}`} onClick={() => (haptic('select'), set({ variant: v }))}>
                  <span><b>{v === 'academic' ? 'Academic' : 'General Training'}</b><small>{v === 'academic' ? "Universitetga o'qishga kirish uchun" : 'Ish va migratsiya uchun'}</small></span>
                  <span className="radio" />
                </button>
              ))}
            </div>
            {goNext(true)}
          </>
        )}

        {step === 'target' && d.exam && (
          <>
            <header className="ob-h">
              <small>{subjectTitle ?? examName}</small>
              <h1>Qaysi natijani maqsad qilasiz?</h1>
              <p>Reja va kunlik vazifalar shu maqsadga qarab tuziladi. Keyin profilda o'zgartirish mumkin.</p>
            </header>
            {d.exam === 'sat' && (
              <div className="ob-card center">
                <div className="big-num tnum">{typeof d.target === 'number' ? d.target : 1400}</div>
                <Slider min={1000} max={1600} step={10} value={typeof d.target === 'number' ? d.target : 1400} onChange={(v) => set({ target: v })} ariaLabel="Maqsad ball" />
                <div className="sat-scale"><span>1000</span><span>1600</span></div>
                <div className="sat-step">
                  <button type="button" className="btn btn-well btn-sm" disabled={(d.target as number) <= 1000} onClick={() => (haptic('select'), set({ target: Math.max(1000, (d.target as number) - 10) }))} aria-label="10 ball kamaytirish">−10</button>
                  <button type="button" className="btn btn-well btn-sm" disabled={(d.target as number) >= 1600} onClick={() => (haptic('select'), set({ target: Math.min(1600, (d.target as number) + 10) }))} aria-label="10 ball oshirish">+10</button>
                </div>
              </div>
            )}
            {d.exam === 'ielts' && (
              <div className="ob-bands" role="radiogroup" aria-label="Maqsad band">
                {[5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9].map((b) => (
                  <button key={b} type="button" role="radio" aria-checked={d.target === b} className={`ob-band tnum${d.target === b ? ' on' : ''}`} onClick={() => (haptic('select'), set({ target: b }))}>{b.toFixed(1)}</button>
                ))}
              </div>
            )}
            {d.exam === 'milliy' && (
              <div className="stack8" role="radiogroup" aria-label="Maqsad daraja">
                {DEFAULT_MILLIY_GRADES.filter((g) => g.grade !== 'C').map((g) => (
                  <button key={g.grade} type="button" role="radio" aria-checked={d.target === g.min} className={`opt${d.target === g.min ? ' on' : ''}`} onClick={() => (haptic('select'), set({ target: g.min }))}>
                    <span><b>{g.grade}</b><small>{GRADE_HINT[g.grade]}</small></span>
                    <span className="radio" />
                  </button>
                ))}
              </div>
            )}
            {d.exam === 'cefr' && (
              <div className="ob-levels" role="radiogroup" aria-label="Maqsad daraja">
                {CEFR_TARGETS.map((l) => (
                  <button key={l.level} type="button" role="radio" aria-checked={d.target === l.level} className={`ob-lvl${d.target === l.level ? ' on' : ''}`} onClick={() => (haptic('select'), set({ target: l.level }))}>
                    <b>{l.level}</b>
                    <span>{l.hint}</span>
                    <small className="tnum">{l.range}</small>
                  </button>
                ))}
              </div>
            )}
            {d.exam === 'cefr' && typeof d.target === 'string' && <p className="ob-fine">{d.target} sertifikati uchun 0–75 shkalada kamida {cefrLevelTarget(d.target)} ball kerak.</p>}
            {goNext(d.target !== null)}
          </>
        )}

        {step === 'date' && (
          <>
            <header className="ob-h">
              <small>{subjectTitle ?? examName}</small>
              <h1>Imtihon qachon?</h1>
              <p>{official.length ? "Rasmiy sanalardan birini tanlang yoki o'zingiz belgilang." : "Taxminiy sanani tanlang — keyin profilda o'zgartirish mumkin."}</p>
            </header>
            {official.length > 0 ? (
              <div className="stack8" role="radiogroup" aria-label="Rasmiy sanalar">
                {official.map((x) => (
                  <button key={x.date} type="button" role="radio" aria-checked={d.examDate === x.date} className={`opt ob-date${d.examDate === x.date ? ' on' : ''}`} onClick={() => (haptic('select'), set({ examDate: x.date }))}>
                    <span>
                      <b>{longDay(x.date)}</b>
                      <small>{x.note || 'Rasmiy sana'} · {diffDays(today, x.date)} kun qoldi</small>
                    </span>
                    <span className="radio" />
                  </button>
                ))}
                <button type="button" className={`opt ob-date${d.examDate && !marks.has(d.examDate) ? ' on' : ''}`} onClick={() => (haptic('select'), setCalOpen(true))}>
                  <span>
                    <b>{d.examDate && !marks.has(d.examDate) ? longDay(d.examDate) : 'Boshqa sana'}</b>
                    <small>{d.examDate && !marks.has(d.examDate) ? `${diffDays(today, d.examDate)} kun qoldi · o'zgartirish` : 'Kalendardan tanlash'}</small>
                  </span>
                  <span className="ob-cal-ic" aria-hidden />
                </button>
              </div>
            ) : (
              <>
                <Calendar value={d.examDate} onChange={(x) => set({ examDate: x })} marks={marks} min={addDaysStr(today, 1)} max={addDaysStr(today, 400)} />
                {d.examDate && <p className="ob-fine">{longDay(d.examDate)} — {diffDays(today, d.examDate)} kun qoldi</p>}
              </>
            )}
            {calOpen && (
              <Sheet onClose={() => setCalOpen(false)} label="Imtihon sanasi">
                <div className="title">Imtihon sanasi</div>
                <Calendar value={d.examDate} onChange={(x) => set({ examDate: x })} marks={marks} min={addDaysStr(today, 1)} max={addDaysStr(today, 400)} />
                <button type="button" className="btn btn-ink btn-block" disabled={!d.examDate} onClick={() => setCalOpen(false)}>
                  {d.examDate ? `${fmtDayStr(d.examDate)} — tanlash` : 'Sanani tanlang'}
                </button>
              </Sheet>
            )}
            {goNext(!!d.examDate)}
          </>
        )}

        {step === 'time' && (
          <>
            <header className="ob-h">
              <small>Jadval</small>
              <h1>Kuniga qancha vaqt ajratasiz?</h1>
              <p>Kunlik vazifalar shu vaqtga sig'adigan qilib beriladi.</p>
            </header>
            <div className="ob-pace" role="radiogroup" aria-label="Kuniga necha daqiqa">
              {PACE.map((p) => (
                <button key={p.m} type="button" role="radio" aria-checked={d.minutes === p.m} className={`ob-pc${d.minutes === p.m ? ' on' : ''}`} onClick={() => (haptic('select'), set({ minutes: p.m }))}>
                  <b className="tnum">{p.m}</b>
                  <span>daqiqa · {p.t}</span>
                </button>
              ))}
            </div>
            <div className="ob-sub-h">Qaysi kunlari?</div>
            <div className="ob-days" role="group" aria-label="O'qish kunlari">
              {[1, 2, 3, 4, 5, 6, 7].map((w) => {
                const on = d.days.includes(w);
                return (
                  <button key={w} type="button" aria-pressed={on} className={`ob-day${on ? ' on' : ''}`} onClick={() => (haptic('select'), setD((x) => ({ ...x, days: x.days.includes(w) ? x.days.filter((y) => y !== w) : [...x.days, w].sort() })))}>
                    {weekdayShort(w)}
                  </button>
                );
              })}
            </div>
            <p className="ob-fine">Haftasiga {d.days.length} kun · taxminan {Math.round((d.days.length * d.minutes) / 6) / 10} soat</p>
            <TimeField label="Botda eslatma" sub="Har kuni shu soatda bugungi vazifalar keladi" value={d.reminder} onChange={(v) => set({ reminder: v })} />
            {goNext(d.days.length > 0)}
          </>
        )}

        {step === 'center' && (
          <>
            <header className="ob-h">
              <small>O'quv markazi</small>
              <h1>O'quv markazida o'qiysizmi?</h1>
              <p>PrepPoint bilan hamkor markaz o'quvchilari markaz orqali 30 kunlik Pro olishi mumkin.</p>
            </header>
            <div className="stack8" role="radiogroup" aria-label="O'quv markazi">
              {([false, true] as const).map((v) => (
                <button key={String(v)} type="button" role="radio" aria-checked={d.inCenter === v} className={`opt${d.inCenter === v ? ' on' : ''}`} onClick={() => (haptic('select'), set({ inCenter: v }))}>
                  <span>
                    <b>{v ? "Ha, markazda o'qiyman" : "Yo'q, mustaqil tayyorlanaman"}</b>
                    <small>{v ? 'Markazni tanlab, ism va guruhni yozasiz' : "Keyin profilda qo'shish mumkin"}</small>
                  </span>
                  <span className="radio" />
                </button>
              ))}
            </div>
            {d.inCenter && <CenterFields draft={center} onChange={setCenter} />}
            {goNext(d.inCenter === false || (d.inCenter === true && centerDraftOk(center)))}
          </>
        )}

        {step === 'placement' && goal && (
          <>
            <section className={`ob-place ${goal.examCode}`} aria-labelledby="ob-place-t">
              <span className="ob-free">Bepul</span>
              <h1 id="ob-place-t">Darajangizni aniqlaymiz</h1>
              <p>
                {goal.examCode === 'milliy' ? goal.subjectTitle : EXAM_NAME[goal.examCode]} formatidagi test: qaysi mavzular tayyor va qaysilari ustida ishlash kerakligini
                ko'rsatadi.
              </p>
              {diag && diag !== 'loading' && (
                <div className="ob-place-k">
                  <div><b className="tnum">{diag.minutes}</b>daqiqa</div>
                  {diag.questions ? <div><b className="tnum">{diag.questions}</b>savol</div> : null}
                  <div><b className="tnum">{goal.daysLeft}</b>kun imtihongacha</div>
                </div>
              )}
            </section>

            {joined && (
              <div className="ob-joined">
                <span className="cn-st wait">Tasdiqlash kutilmoqda</span>
                <span>«{joined}» ga so'rov yuborildi. Markaz tasdiqlasa, profilda ko'rinadi.</span>
              </div>
            )}

            <section className="ob-tiers" aria-label="Bepul va Pro">
              <div className="ob-tier">
                <b>Bepul</b>
                <ul>
                  <li>Daraja testi</li>
                  <li>Lug'at kartochkalari</li>
                  <li>Kuniga bir nechta mashq, natijasi to'g'ri / noto'g'ri</li>
                  <li>Botda kunlik savol</li>
                </ul>
              </div>
              <div className="ob-tier pro">
                <b>Pro{me.isPro ? ' · sizda faol' : ''}</b>
                <ul>
                  <li>Daraja testi natijasi va bo'limlar tahlili</li>
                  <li>Imtihongacha shaxsiy reja</li>
                  <li>Cheksiz mashq va mock, izohlar bilan</li>
                </ul>
              </div>
            </section>
            {diag !== null && (
              <p className="ob-fine">
                {me.isPro
                  ? `Natija va shaxsiy reja test tugashi bilan tayyor bo'ladi${plan && !plan.locked && plan.items.length ? ` — rejada ${plan.items.filter((i) => i.kind === 'mock').length} ta mock bor` : ''}.`
                  : "Test bepul. Natija va shaxsiy reja Pro bilan ochiladi — testdan keyin o'zingiz qaror qilasiz."}
              </p>
            )}

            <div className="ob-foot">
              {diag === 'loading' ? (
                <button type="button" className="btn btn-primary btn-block" disabled>Test tayyorlanmoqda…</button>
              ) : diag ? (
                <>
                  <button type="button" className="btn btn-primary btn-block" disabled={busy} onClick={startPlacement}>
                    {diag.resume ? 'Daraja testini davom ettirish' : 'Daraja testini boshlash'}
                  </button>
                  <button type="button" className="ob-later" onClick={() => nav('/', { replace: true })}>Keyinroq, bosh sahifaga</button>
                </>
              ) : (
                <>
                  <p className="ob-fine">Bu yo'nalish uchun daraja testi tez orada qo'shiladi. Hozircha lug'at va mashqlardan boshlang.</p>
                  <button type="button" className="btn btn-primary btn-block" onClick={() => nav('/', { replace: true })}>Bosh sahifaga</button>
                </>
              )}
            </div>
          </>
        )}
      </div>
      {toast}
    </div>
  );
}
