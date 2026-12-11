/**
 * Yangi imtihon qo'shish — bitta sahifa, bosqichlarsiz (onboarding faqat birinchi kirish uchun):
 *   IELTS turi (Academic / General) → maqsad → imtihon sanasi → «Reja tuzish».
 * O'z bahosi, eng qiyin mavzular va oldingi ball so'ralmaydi — darajani daraja testi aniqlaydi (baseline: unknown).
 * Kunlik vaqt, kunlar va eslatma joriy rejadan olinadi (profilda o'zgartiriladi). 402 direction_pro → /pro?exam=.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { addDaysStr, diffDays, isoWeekday, tashkentToday, type CreateGoalsReq, type CreateGoalsRes, type ExamDateView } from '@marra/shared';
import { api, ApiError } from '../api';
import { useSession } from '../session';
import { haptic } from '../telegram';
import { BackLink, MONTH_NAMES, fmtDayStr, useApiErrorHandler, useBack } from '../components/ui';
import { Calendar, Sheet, Slider } from '../components/controls';
import { Bubble } from '../components/bubble';
import { daysLabel, examRows, scheduleFrom } from '../components/examRows';
import { backTarget } from './vocab/kit';
import './onboarding/onboarding.css';
import './addExam.css';

type Exam = 'sat' | 'ielts' | 'cefr';
type Cefr = 'B1' | 'B2' | 'C1';
const isExam = (x: unknown): x is Exam => x === 'sat' || x === 'ielts' || x === 'cefr';
const NAME: Record<Exam, string> = { sat: 'SAT', ielts: 'IELTS', cefr: 'CEFR Multilevel' };
const IELTS_BANDS = [5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9];
const CEFR_TARGETS: { level: Cefr; range: string; hint: string }[] = [
  { level: 'B1', range: '38–50 ball', hint: "O'rta daraja" },
  { level: 'B2', range: '51–64 ball', hint: "O'rtadan yuqori" },
  { level: 'C1', range: '65–75 ball', hint: 'Yuqori daraja' },
];
const DEFAULT_TARGET: Record<Exam, number | Cefr> = { sat: 1400, ielts: 6.5, cefr: 'B2' };
const WEEKDAY_FULL = ['', 'dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba', 'yakshanba'];
const longDay = (d: string) => `${Number(d.slice(8, 10))}-${MONTH_NAMES[Number(d.slice(5, 7)) - 1]}, ${WEEKDAY_FULL[isoWeekday(d)]}`;

export function AddExam() {
  const { exam: raw } = useParams();
  const { me, exam: current, setExam, refresh } = useSession();
  if (!isExam(raw)) return <Navigate to="/" replace />;
  // shu imtihon maqsadi allaqachon bor — o'sha imtihonga o'tamiz
  const existing = me.goals.find((g) => g.examCode === raw);
  if (existing) return <SwitchTo exam={raw} setExam={setExam} />;
  // shu imtihon Pro'si kerak — formani to'ldirib, oxirida 402 olishdan oldin aytamiz
  if (examRows(me).find((r) => r.exam === raw)?.state === 'pro') return <NeedPro exam={raw} />;
  return <AddExamForm key={raw} exam={raw} current={current} refresh={refresh} setExam={setExam} />;
}

function NeedPro({ exam }: { exam: Exam }) {
  const back = backTarget('/');
  useBack(back);
  const nav = useNavigate();
  return (
    <div className="screen no-tab ob ax">
      <BackLink to={back} />
      <div className="ob-body">
        <header className="ob-h">
          <h1>{NAME[exam]} uchun Pro kerak</h1>
          <p>Har imtihonning o'z rejasi bor. {NAME[exam]}'ni qo'shish uchun {NAME[exam]} Pro'sini oling — keyin shu sahifaga qaytib, maqsad va sanani tanlaysiz.</p>
        </header>
        <div className="ob-foot">
          {/* push (replace emas): to'lovdan keyin «Orqaga» — shu sahifaga, Pro bo'lgach forma ochiladi */}
          <button type="button" className="btn btn-primary btn-block ob-cta" onClick={() => (haptic('tap'), nav(`/pro?exam=${exam}`, { state: { fromAdd: exam } }))}>
            {NAME[exam]} Pro olish
          </button>
        </div>
      </div>
    </div>
  );
}

function SwitchTo({ exam, setExam }: { exam: Exam; setExam: (e: Exam) => void }) {
  useEffect(() => setExam(exam), [exam, setExam]);
  return <Navigate to="/" replace />;
}

function AddExamForm({ exam, current, refresh, setExam }: { exam: Exam; current: string; refresh: () => Promise<unknown>; setExam: (e: Exam) => void }) {
  const back = backTarget('/');
  useBack(back);
  const nav = useNavigate();
  const { me } = useSession();
  const { handle, toast } = useApiErrorHandler();
  const today = tashkentToday();
  const [variant, setVariant] = useState<'academic' | 'general'>('academic');
  const [target, setTarget] = useState<number | Cefr>(DEFAULT_TARGET[exam]);
  const [examDate, setExamDate] = useState<string | null>(null);
  const [dates, setDates] = useState<ExamDateView[]>([]);
  const [calOpen, setCalOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const schedule = useMemo(() => scheduleFrom(me.goals, current as Exam), [me.goals, current]);

  // forma shu imtihon rangida; chiqishda — sessiyadagi joriy imtihon rangi (qo'shilgan bo'lsa — yangisi)
  const currentRef = useRef(current);
  currentRef.current = current;
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.exam = exam;
    return () => {
      root.dataset.exam = currentRef.current;
    };
  }, [exam]);
  useEffect(() => {
    api<ExamDateView[]>(`/exam-dates?exam=${exam}`)
      .then(setDates)
      .catch(() => setDates([]));
  }, [exam]);

  const marks = useMemo(() => new Map(dates.map((x) => [x.date, x.note || 'Rasmiy sana'])), [dates]);
  const official = useMemo(
    () =>
      dates
        .filter((x) => x.date > today && x.date <= addDaysStr(today, 400))
        .sort((a, b) => (a.date < b.date ? -1 : 1))
        .slice(0, 4),
    [dates, today],
  );
  // ro'yxatdagi 4 ta sanadan boshqasi (kalendardan tanlangan rasmiy sana ham) — «Boshqa sana» qatorida ko'rinadi
  const custom = !!examDate && !official.some((x) => x.date === examDate);

  const submit = async () => {
    if (!examDate || busy) return;
    haptic('tap');
    setBusy(true);
    const body: CreateGoalsReq = {
      examCode: exam,
      variant: exam === 'ielts' ? variant : undefined,
      target,
      examDate,
      minutesPerDay: schedule.minutesPerDay,
      studyDays: schedule.studyDays,
      reminderAt: schedule.reminderAt,
      baseline: { type: 'unknown' },
    };
    try {
      await api<CreateGoalsRes>('/goals', { body });
      setExam(exam);
      await refresh().catch(() => undefined);
      haptic('success');
      nav('/', { replace: true });
    } catch (e) {
      if (e instanceof ApiError && e.status === 402) {
        // push: to'lovdan keyin «Orqaga» shu formaga qaytaradi
        nav(`/pro?exam=${exam}`, { state: { fromAdd: exam } });
        return;
      }
      handle(e);
      setBusy(false);
    }
  };

  const sat = typeof target === 'number' ? target : 1400;
  return (
    <div className="screen no-tab ob ax">
      <BackLink to={back} />
      <div className="ob-body">
        <header className="ob-h">
          <h1>{NAME[exam]}'ni qo'shish</h1>
          <p>Faqat maqsad va sana. Darajangizni keyin daraja testi aniqlaydi, reja shunga qarab tuziladi.</p>
        </header>

        {exam === 'ielts' && (
          <>
            <div className="ob-sub-h">Turi</div>
            <div className="ax-seg" role="radiogroup" aria-label="IELTS turi">
              {(['academic', 'general'] as const).map((v) => (
                <button key={v} type="button" role="radio" aria-checked={variant === v} className={variant === v ? 'on' : ''} onClick={() => (haptic('select'), setVariant(v))}>
                  <b>{v === 'academic' ? 'Academic' : 'General Training'}</b>
                  <small>{v === 'academic' ? "O'qishga kirish" : 'Ish va migratsiya'}</small>
                </button>
              ))}
            </div>
          </>
        )}

        <div className="ob-sub-h">Maqsad</div>
        {exam === 'sat' && (
          <div className="ob-card center">
            <div className="big-num tnum">{sat}</div>
            <Slider min={1000} max={1600} step={10} value={sat} onChange={(v) => setTarget(v)} ariaLabel="Maqsad ball" />
            <div className="ob-scale">
              <span>1000</span>
              <span>1600</span>
            </div>
            <div className="ob-step10">
              <button type="button" className="btn btn-well btn-sm" disabled={sat <= 1000} onClick={() => (haptic('select'), setTarget(Math.max(1000, sat - 10)))} aria-label="10 ball kamaytirish">−10</button>
              <button type="button" className="btn btn-well btn-sm" disabled={sat >= 1600} onClick={() => (haptic('select'), setTarget(Math.min(1600, sat + 10)))} aria-label="10 ball oshirish">+10</button>
            </div>
          </div>
        )}
        {exam === 'ielts' && (
          <div className="ob-bands" role="radiogroup" aria-label="Maqsad band">
            {IELTS_BANDS.map((b) => (
              <button key={b} type="button" role="radio" aria-checked={target === b} className={`ob-band tnum${target === b ? ' on' : ''}`} onClick={() => (haptic('select'), setTarget(b))}>
                {b.toFixed(1)}
              </button>
            ))}
          </div>
        )}
        {exam === 'cefr' && (
          <div className="ob-levels" role="radiogroup" aria-label="Maqsad daraja">
            {CEFR_TARGETS.map((l) => (
              <button key={l.level} type="button" role="radio" aria-checked={target === l.level} className={`ob-lvl${target === l.level ? ' on' : ''}`} onClick={() => (haptic('select'), setTarget(l.level))}>
                <b>{l.level}</b>
                <span>{l.hint}</span>
                <small className="tnum">{l.range}</small>
              </button>
            ))}
          </div>
        )}

        <div className="ob-sub-h">Imtihon sanasi</div>
        <div className="stack8">
          <div className="stack8" role="radiogroup" aria-label="Rasmiy imtihon sanalari">
          {official.map((x) => (
            <button key={x.date} type="button" role="radio" aria-checked={examDate === x.date} className={`opt ob-date${examDate === x.date ? ' on' : ''}`} onClick={() => (haptic('select'), setExamDate(x.date))}>
              <Bubble on={examDate === x.date} fill />
              <span className="opt-t">
                <b>{longDay(x.date)}</b>
                <small>{x.note || 'Rasmiy sana'} · {diffDays(today, x.date)} kun qoldi</small>
              </span>
            </button>
          ))}
          </div>
          <button type="button" aria-haspopup="dialog" className={`opt ob-date${custom ? ' on' : ''}`} onClick={() => (haptic('select'), setCalOpen(true))}>
            <Bubble on={custom} fill />
            <span className="opt-t">
              <b>{custom && examDate ? longDay(examDate) : official.length ? 'Boshqa sana' : 'Sanani tanlash'}</b>
              <small>{custom && examDate ? `${diffDays(today, examDate)} kun qoldi · o'zgartirish` : 'Kalendardan tanlash'}</small>
            </span>
            <span className="ob-cal-ic" aria-hidden />
          </button>
        </div>
        {calOpen && (
          <Sheet onClose={() => setCalOpen(false)} label="Imtihon sanasi">
            <div className="title">Imtihon sanasi</div>
            <Calendar value={examDate} onChange={(x) => setExamDate(x)} marks={marks} min={addDaysStr(today, 1)} max={addDaysStr(today, 400)} />
            <button type="button" className="btn btn-primary btn-block" disabled={!examDate} onClick={() => setCalOpen(false)}>
              {examDate ? `${fmtDayStr(examDate)} — tanlash` : 'Sanani tanlang'}
            </button>
          </Sheet>
        )}

        <div className="ax-sched">
          <b>Kuniga {schedule.minutesPerDay} daqiqa · {daysLabel(schedule.studyDays)} · {schedule.reminderAt}</b>
          <small>{me.goals.length ? "Joriy rejangizdan olindi — Profilda o'zgartirish mumkin" : "Standart jadval — Profilda o'zgartirish mumkin"}</small>
        </div>

        <div className="ob-foot">
          <button type="button" className="btn btn-primary btn-block ob-cta" disabled={!examDate || busy} onClick={() => void submit()}>
            {busy ? 'Reja tuzilmoqda…' : examDate ? 'Reja tuzish' : 'Imtihon sanasini tanlang'}
          </button>
        </div>
      </div>
      {toast}
    </div>
  );
}
