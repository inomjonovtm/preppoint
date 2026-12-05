import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DEFAULT_MILLIY_GRADES, addDaysStr, diffDays, isoWeekday, tashkentToday, validTarget, type AttemptView, type CreateGoalsRes, type ExamCode, type ExamDateView, type GoalBaseline, type PlanRes, type SubjectView } from '@marra/shared';
import { api } from '../../api';
import { useSession } from '../../session';
import { backButton, haptic } from '../../telegram';
import { ErrorBox, MONTH_NAMES, Spinner, fmtDayStr, useApiErrorHandler, weekdayShort } from '../../components/ui';
import './onboarding.css';

type Level = 'unknown' | 'score' | 'beginner';
interface Draft {
  exam: ExamCode | null;
  subjects: string[];
  variant: 'academic' | 'general';
  target: number | null;
  level: Level;
  levelScore: string;
  examDate: string | null;
  minutes: 20 | 40 | 60 | 90;
  days: number[];
  reminder: string;
}

const EXAM_BLOCKS: { code: ExamCode; title: string; sub: string }[] = [
  { code: 'sat', title: 'SAT', sub: 'Math · Reading & Writing' },
  { code: 'ielts', title: 'IELTS', sub: 'Academic yoki General' },
  { code: 'milliy', title: 'Milliy sertifikat', sub: 'Matematika, ona tili, tarix…' },
];
const GRADE_HINT: Record<string, string> = { 'A+': '70 balldan yuqori · grant uchun', A: '65–69,9 ball', 'B+': '60–64,9 ball', B: '55–59,9 ball', 'C+': '50–54,9 ball' };
const REMINDERS = Array.from({ length: 33 }, (_, i) => `${String(6 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);

function Progress({ step, total }: { step: number; total: number }) {
  return (
    <div className="track dark" style={{ height: 8 }} aria-label={`${step}-qadam, jami ${total}`}>
      <i style={{ width: `${(step / total) * 100}%` }} />
    </div>
  );
}

function Calendar({ value, onChange, marks, min, max }: { value: string | null; onChange: (d: string) => void; marks: Map<string, string>; min: string; max: string }) {
  const [month, setMonth] = useState((value ?? min).slice(0, 7));
  const [y, m] = month.split('-').map(Number);
  const first = `${month}-01`;
  const daysIn = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = isoWeekday(first) - 1;
  const shift = (dlt: number) => {
    const nm = new Date(Date.UTC(y, m - 1 + dlt, 1)).toISOString().slice(0, 7);
    if (nm >= min.slice(0, 7) && nm <= max.slice(0, 7)) setMonth(nm);
  };
  return (
    <div className="cal">
      <div className="between cal-m">
        <button className="cal-nav" onClick={() => shift(-1)} aria-label="Oldingi oy">‹</button>
        <b>{MONTH_NAMES[m - 1][0].toUpperCase() + MONTH_NAMES[m - 1].slice(1)} {y}</b>
        <button className="cal-nav" onClick={() => shift(1)} aria-label="Keyingi oy">›</button>
      </div>
      <div className="cal-g">
        {[1, 2, 3, 4, 5, 6, 7].map((w) => <span key={w} className="w">{weekdayShort(w)}</span>)}
        {Array.from({ length: lead }, (_, i) => <span key={`e${i}`} />)}
        {Array.from({ length: daysIn }, (_, i) => {
          const day = `${month}-${String(i + 1).padStart(2, '0')}`;
          const off = day < min || day > max;
          return (
            <button key={day} disabled={off} className={`${day === value ? 'sel' : ''} ${marks.has(day) ? 'mark' : ''}`} onClick={() => (haptic('select'), onChange(day))} title={marks.get(day)}>
              {i + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Onboarding() {
  const nav = useNavigate();
  const { me, refresh, setExam } = useSession();
  const { handle, toast } = useApiErrorHandler();
  const [step, setStep] = useState(1);
  const [d, setD] = useState<Draft>({ exam: null, subjects: [], variant: 'academic', target: null, level: 'unknown', levelScore: '', examDate: null, minutes: 40, days: [1, 2, 3, 4, 5, 6], reminder: '19:00' });
  const [subjects, setSubjects] = useState<SubjectView[] | null>(null);
  const [dates, setDates] = useState<ExamDateView[]>([]);
  const [busy, setBusy] = useState(false);
  const [plan, setPlan] = useState<PlanRes | null>(null);
  const today = tashkentToday();
  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));

  useEffect(() => {
    if (d.exam) document.documentElement.dataset.exam = d.exam;
  }, [d.exam]);
  useEffect(() => {
    if (d.exam === 'milliy' && !subjects) api<SubjectView[]>('/subjects?exam=milliy').then(setSubjects).catch(handle);
  }, [d.exam, subjects, handle]);
  useEffect(() => {
    if (d.exam) api<ExamDateView[]>(`/exam-dates?exam=${d.exam}${d.subjects[0] ? `&subject=${d.subjects[0]}` : ''}`).then(setDates).catch(() => setDates([]));
  }, [d.exam, d.subjects]);

  // 2-qadam SAT uchun o'tkazib yuboriladi
  const steps = d.exam === 'sat' ? [1, 3, 4, 5, 6, 7] : [1, 2, 3, 4, 5, 6, 7];
  const idx = Math.max(0, steps.indexOf(step));
  const next = () => setStep(steps[Math.min(steps.length - 1, idx + 1)]);
  const prev = () => setStep(steps[Math.max(0, idx - 1)]);
  useEffect(() => backButton(step > 1 && step < 7 ? prev : me.onboarded && step === 1 ? () => nav(-1) : null));

  const scoreNum = Number(d.levelScore.replace(',', '.'));
  const scoreOk = d.level !== 'score' || (d.exam !== null && d.levelScore !== '' && validTarget(d.exam, scoreNum));
  const marks = useMemo(() => new Map(dates.map((x) => [x.date, x.note || 'Rasmiy sana'])), [dates]);

  const create = async () => {
    if (!d.exam || d.target === null || !d.examDate) return;
    setBusy(true);
    try {
      const baseline: GoalBaseline = d.level === 'score' ? { type: 'score', value: scoreNum } : { type: d.level };
      const r = await api<CreateGoalsRes>('/goals', {
        body: { examCode: d.exam, subjectSlugs: d.exam === 'milliy' ? d.subjects : undefined, variant: d.exam === 'ielts' ? d.variant : undefined, target: d.target, examDate: d.examDate, minutesPerDay: d.minutes, studyDays: d.days, reminderAt: d.reminder, baseline },
      });
      setPlan(await api<PlanRes>(`/plan?goalId=${r.goals[0].id}`));
      setExam(d.exam);
      await refresh();
      haptic('success');
      setStep(7);
    } catch (e) {
      handle(e);
    } finally {
      setBusy(false);
    }
  };

  const startDiagnostic = async () => {
    const item = plan?.items.find((i) => i.kind === 'diagnostic' && i.date === today && i.status === 'todo');
    if (!item?.testId) return nav('/', { replace: true });
    setBusy(true);
    try {
      const a = await api<AttemptView>(`/tests/${item.testId}/start`, { body: { planItemId: item.id } });
      nav(`/play/${a.id}`, { replace: true });
    } catch (e) {
      handle(e);
      setBusy(false);
    }
  };

  return (
    <div className="screen no-tab ob">
      <Progress step={idx + 1} total={steps.length} />

      {step === 1 && (
        <>
          <div className="hi">
            {me.onboarded ? 'Yangi maqsad.' : `Salom, ${me.firstName ?? "do'stim"}.`}
            <br />
            Qaysi imtihonga tayyorlanasan?
          </div>
          {EXAM_BLOCKS.map((b) => (
            <button key={b.code} className={`exam-block ${b.code}`} onClick={() => (haptic('tap'), set({ exam: b.code, target: b.code === 'sat' ? 1400 : null, subjects: [] }), setStep(b.code === 'sat' ? 3 : 2))}>
              <span className="t">{b.title}</span>
              <span className="s">{b.sub}</span>
            </button>
          ))}
          <p className="mut small" style={{ margin: 0 }}>Keyin profilda ikkinchi imtihon qo'shish mumkin.</p>
        </>
      )}

      {step === 2 && d.exam === 'milliy' && (
        <>
          <div className="hi">Qaysi fandan?</div>
          <p className="mut small" style={{ margin: 0 }}>Bir nechtasini tanlash mumkin — har biriga alohida reja.</p>
          {!subjects ? (
            <Spinner />
          ) : (
            <div className="chips">
              {subjects.map((s) => {
                const on = d.subjects.includes(s.slug);
                return (
                  <button key={s.slug} className={`chip milliy${on ? ' on' : ''}`} onClick={() => (haptic('select'), setD((x) => ({ ...x, subjects: x.subjects.includes(s.slug) ? x.subjects.filter((y) => y !== s.slug) : [...x.subjects, s.slug] })))}>
                    {s.title}
                  </button>
                );
              })}
            </div>
          )}
          <button className="btn btn-ink btn-block ob-next" disabled={!d.subjects.length} onClick={next}>Davom etish</button>
        </>
      )}

      {step === 2 && d.exam === 'ielts' && (
        <>
          <div className="hi">Qaysi IELTS?</div>
          {(['academic', 'general'] as const).map((v) => (
            <button key={v} className={`opt${d.variant === v ? ' on' : ''}`} onClick={() => (haptic('select'), set({ variant: v }))}>
              <span><b>{v === 'academic' ? 'Academic' : 'General Training'}</b><small>{v === 'academic' ? "Universitetga o'qishga kirish uchun" : 'Ish va migratsiya uchun'}</small></span>
              <span className="radio" />
            </button>
          ))}
          <button className="btn btn-ink btn-block ob-next" onClick={next}>Davom etish</button>
        </>
      )}

      {step === 3 && d.exam && (
        <>
          <div className="hi">Qaysi natijani olmoqchisan?</div>
          {d.exam === 'sat' && (
            <div className="card center">
              <div className="big-num">{d.target ?? 1400}</div>
              <input type="range" min={1000} max={1600} step={10} value={d.target ?? 1400} onChange={(e) => set({ target: Number(e.target.value) })} aria-label="Maqsad ball" />
              <div className="between small mut"><span>1000</span><span>1600</span></div>
            </div>
          )}
          {d.exam === 'ielts' && (
            <div className="chips">
              {[5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9].map((b) => (
                <button key={b} className={`chip ielts${d.target === b ? ' on' : ''}`} onClick={() => (haptic('select'), set({ target: b }))}>{b.toFixed(1)}</button>
              ))}
            </div>
          )}
          {d.exam === 'milliy' &&
            DEFAULT_MILLIY_GRADES.filter((g) => g.grade !== 'C').map((g) => (
              <button key={g.grade} className={`opt${d.target === g.min ? ' on' : ''}`} onClick={() => (haptic('select'), set({ target: g.min }))}>
                <span><b>{g.grade}</b><small>{GRADE_HINT[g.grade]}</small></span>
                <span className="radio" />
              </button>
            ))}
          <button className="btn btn-ink btn-block ob-next" disabled={d.target === null} onClick={next}>Davom etish</button>
        </>
      )}

      {step === 4 && (
        <>
          <div className="hi">Hozir qaysi darajadasan?</div>
          {(
            [
              ['unknown', 'Bilmayman', 'Daraja testi aniqlaydi (25–30 daqiqa)'],
              ['score', 'Oldin topshirganman', 'Ballni kiritaman'],
              ['beginner', 'Endi boshlayapman', 'Noldan reja'],
            ] as const
          ).map(([v, t, s]) => (
            <button key={v} className={`opt${d.level === v ? ' on' : ''}`} onClick={() => (haptic('select'), set({ level: v }))}>
              <span><b>{t}</b><small>{s}</small></span>
              <span className="radio" />
            </button>
          ))}
          {d.level === 'score' && (
            <input className="input" inputMode="decimal" placeholder={d.exam === 'sat' ? 'Masalan: 1250' : d.exam === 'ielts' ? 'Masalan: 6.0' : 'Masalan: 58'} value={d.levelScore} onChange={(e) => set({ levelScore: e.target.value })} />
          )}
          {d.level === 'score' && d.levelScore !== '' && !scoreOk && <div className="small" style={{ color: 'var(--bad)' }}>Ball imtihon shkalasida bo'lsin</div>}
          <button className="btn btn-ink btn-block ob-next" disabled={!scoreOk} onClick={next}>Davom etish</button>
        </>
      )}

      {step === 5 && (
        <>
          <div className="hi">Imtihon qachon?</div>
          <Calendar value={d.examDate} onChange={(x) => set({ examDate: x })} marks={marks} min={addDaysStr(today, 1)} max={addDaysStr(today, 400)} />
          <p className="mut small" style={{ margin: 0 }}>
            {d.examDate
              ? `${fmtDayStr(d.examDate)} — ${diffDays(today, d.examDate)} kun qoldi${marks.has(d.examDate) ? ` · ${marks.get(d.examDate)}` : ''}`
              : marks.size
                ? 'Rangli kunlar — rasmiy sanalar. Istalgan kunni ham tanlash mumkin.'
                : 'Imtihon kunini tanlang.'}
          </p>
          <button className="btn btn-ink btn-block ob-next" disabled={!d.examDate} onClick={next}>Davom etish</button>
        </>
      )}

      {step === 6 && (
        <>
          <div className="hi">Kuniga qancha vaqt ajrata olasan?</div>
          <div className="chips">
            {([20, 40, 60, 90] as const).map((m) => (
              <button key={m} className={`chip${d.minutes === m ? ' on' : ''}`} onClick={() => (haptic('select'), set({ minutes: m }))}>{m} daq</button>
            ))}
          </div>
          <div className="h">Qaysi kunlari?</div>
          <div className="chips">
            {[1, 2, 3, 4, 5, 6, 7].map((w) => {
              const on = d.days.includes(w);
              return (
                <button key={w} className={`chip${on ? ' on' : ''}`} onClick={() => (haptic('select'), setD((x) => ({ ...x, days: x.days.includes(w) ? x.days.filter((y) => y !== w) : [...x.days, w].sort() })))}>
                  {weekdayShort(w)}
                </button>
              );
            })}
          </div>
          <div className="h">Botda eslatma</div>
          <label className="opt on" style={{ cursor: 'default' }}>
            <span><b>Har kuni</b><small>Bugungi vazifalar ro'yxati keladi</small></span>
            <select value={d.reminder} onChange={(e) => set({ reminder: e.target.value })} aria-label="Eslatma soati">
              {REMINDERS.map((r) => <option key={r}>{r}</option>)}
            </select>
          </label>
          <button className="btn btn-ink btn-block ob-next" disabled={!d.days.length || busy} onClick={create}>{busy ? 'Reja tuzilmoqda…' : 'Rejani tuzish'}</button>
        </>
      )}

      {step === 7 && plan && (() => {
        const mocks = plan.items.filter((i) => i.kind === 'mock');
        const timeline: { k: string; t: string }[] = [
          ...plan.items.filter((i) => i.kind === 'diagnostic').slice(0, 1).map((i) => ({ k: 'ink', t: i.date === today ? 'Bugun — daraja testi' : `${fmtDayStr(i.date)} — daraja testi` })),
          ...mocks.slice(0, 2).map((m, n) => ({ k: 'acc', t: `${fmtDayStr(m.date)} — ${n + 1}-mock` })),
          ...(mocks.length > 3 ? [{ k: 'neu', t: `… yana ${mocks.length - 3} ta mock` }] : []),
          ...(mocks.length > 2 ? [{ k: 'acc', t: `${fmtDayStr(mocks[mocks.length - 1].date)} — oxirgi mock` }] : []),
          { k: 'ink', t: `${fmtDayStr(plan.goal.examDate)} — imtihon` },
        ];
        const hasDiagToday = plan.items.some((i) => i.kind === 'diagnostic' && i.date === today);
        return (
          <>
            <div className="result">
              <small>{plan.goal.subjectTitle}</small>
              <div className="title" style={{ marginTop: 6 }}>Rejang tayyor</div>
              <div className="ready-k">
                <div><b>{plan.goal.daysLeft}</b>kun</div>
                <div><b>{mocks.length}</b>mock</div>
                <div><b>{plan.goal.minutesPerDay}</b>daq/kun</div>
              </div>
            </div>
            <div className="card stack8">
              {timeline.map((x, i) => (
                <div key={i} className="row"><span className={`tl-dot ${x.k}`} />{x.t}</div>
              ))}
            </div>
            {d.exam === 'milliy' && d.subjects.length > 1 && <p className="mut small" style={{ margin: 0 }}>Har bir fanga alohida reja tuzildi — Bosh sahifada ko'rasiz.</p>}
            {!mocks.length && <p className="mut small" style={{ margin: 0 }}>Bu fan bo'yicha mock testlar tez orada qo'shiladi — reja o'zi yangilanadi.</p>}
            <button className="btn btn-primary btn-block ob-next" disabled={busy} onClick={hasDiagToday ? startDiagnostic : () => nav('/', { replace: true })}>
              {hasDiagToday ? 'Daraja testini boshlash' : 'Bosh sahifaga'}
            </button>
            {hasDiagToday && <button className="btn btn-outline btn-block" onClick={() => nav('/', { replace: true })}>Keyinroq</button>}
          </>
        );
      })()}
      {step === 7 && !plan && <ErrorBox error="Reja yuklanmadi" retry={() => setStep(6)} />}
      {toast}
    </div>
  );
}
