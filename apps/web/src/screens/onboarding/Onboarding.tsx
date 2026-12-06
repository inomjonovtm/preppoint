/**
 * Birinchi kirish — «o'zingiz haqingizda» qisqa viktorina: imtihon → nega → qayerga → (IELTS moduli) → o'z bahosi →
 * eng qiyin joylar → oldingi natija → maqsad → sana → kunlik vaqt → o'qish vaqti → qayerdan eshitgan → o'quv markazi →
 * «Profilingiz tayyorlanmoqda…» → shaxsiy xulosa va bepul daraja testi.
 * Javoblar User.settings.profile ga (PUT /me/profile), maqsad — POST /goals. Test bepul; natija va shaxsiy reja — Pro.
 * Qo'shimcha yo'nalish: profil savollari (nega, qayerga, qayerdan eshitgan) javob berilgan bo'lsa qayta so'ralmaydi;
 * 402 `direction_pro` — /pro?exam=<kod>.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  addDaysStr,
  cefrLevelTarget,
  diffDays,
  isoWeekday,
  meHasExamPro,
  tashkentToday,
  validTarget,
  type AttemptView,
  type CenterMeRes,
  type CreateGoalsReq,
  type CreateGoalsRes,
  type ExamDateView,
  type GoalBaseline,
  type GoalSummary,
  type PlanRes,
  type TestCard,
  type UserProfile,
} from '@marra/shared';
import { LogoMark } from '../../components/logo';
import { api, ApiError } from '../../api';
import { useSession } from '../../session';
import { backButton, haptic } from '../../telegram';
import { MONTH_NAMES, fmtDayStr, useApiErrorHandler, weekdayShort } from '../../components/ui';
import { Calendar, Sheet, Slider, TimeField } from '../../components/controls';
import { CenterFields, centerDraftOk, joinCenter, useCenterDraft } from '../../components/center';
import './onboarding.css';

type Exam = 'sat' | 'ielts' | 'cefr';
type CefrTarget = 'B1' | 'B2' | 'C1';
type Minutes = 20 | 40 | 60 | 90;
type Why = NonNullable<UserProfile['why']>;
type StudyTime = NonNullable<UserProfile['studyTime']>;
type Heard = NonNullable<UserProfile['heardFrom']>;
type Took = 'no' | 'score' | 'forgot';
type StepId = 'exam' | 'why' | 'where' | 'branch' | 'level' | 'hard' | 'before' | 'target' | 'date' | 'time' | 'when' | 'heard' | 'center' | 'ready';
interface Draft {
  exam: Exam | null;
  variant: 'academic' | 'general';
  why: Why | null;
  where: string | null;
  rating: Record<string, number>;
  weak: string[];
  took: Took | null;
  prev: number;
  target: number | CefrTarget | null;
  examDate: string | null;
  minutes: Minutes;
  days: number[];
  studyTime: StudyTime | null;
  reminder: string;
  heard: Heard | null;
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

const EXAMS: Exam[] = ['sat', 'ielts', 'cefr'];
const isExam = (v: unknown): v is Exam => typeof v === 'string' && (EXAMS as string[]).includes(v);
const EXAM_BLOCKS: Record<Exam, { title: string; sub: string; cap: string }> = {
  sat: { title: 'SAT', sub: 'Xorijiy universitetlarga kirish: Math va Reading & Writing', cap: '1600 gacha' },
  ielts: { title: 'IELTS', sub: "Chet elda o'qish, ish va migratsiya uchun ingliz tili", cap: '9.0 gacha' },
  cefr: { title: 'CEFR', sub: 'Ingliz tili milliy sertifikati · B1, B2, C1', cap: '75 ball' },
};
const EXAM_NAME: Record<Exam, string> = { sat: 'SAT', ielts: 'IELTS', cefr: 'CEFR Multilevel' };

const WHY: { k: Why; t: string; s: string }[] = [
  { k: 'abroad', t: "Chet elda o'qish", s: 'Bakalavr yoki magistratura' },
  { k: 'grant', t: 'Grant yoki stipendiya', s: "Bepul yoki arzon o'qish imkoniyati" },
  { k: 'local', t: 'OTMga kirish', s: "O'zbekistondagi universitetga" },
  { k: 'work', t: "Ish yoki ko'chib ketish", s: 'Viza, ish joyi, migratsiya' },
  { k: 'growth', t: "O'zim uchun", s: "Bilimimni oshirish va o'zimni sinash" },
];
const WHY_SAY: Record<Why, string> = {
  abroad: "Chet elda o'qish — zo'r maqsad",
  grant: 'Grant — natija hal qiladigan maqsad',
  local: 'OTMga kirish — aniq maqsad',
  work: "Ish va ko'chish — amaliy maqsad",
  growth: "O'zingiz uchun — eng yaxshi sabab",
};
const REGIONS: { k: string; t: string; s?: string }[] = [
  { k: 'usa', t: 'AQSh' },
  { k: 'uk', t: 'Buyuk Britaniya' },
  { k: 'europe', t: 'Yevropa', s: 'Germaniya, Italiya, Polsha…' },
  { k: 'asia', t: 'Osiyo', s: 'Koreya, Yaponiya, Xitoy, Malayziya' },
  { k: 'canada_aus', t: 'Kanada yoki Avstraliya' },
  { k: 'uz', t: "O'zbekistonda" },
  { k: 'undecided', t: 'Hali bilmayman' },
];
const UNIS: { k: string; t: string; s?: string }[] = [
  { k: 'state_uni', t: 'Davlat universiteti' },
  { k: 'branch_uni', t: 'Xorijiy universitet filiali', s: 'Toshkentdagi xalqaro universitetlar' },
  { k: 'private_uni', t: 'Xususiy universitet' },
  { k: 'undecided', t: 'Hali bilmayman' },
];
const whereOptions = (why: Why | null) => (why === 'local' ? UNIS : REGIONS.filter((r) => r.k !== 'uz' || why === 'grant'));
const WHERE_TITLE: Partial<Record<Why, string>> = { abroad: "Qaysi davlatda o'qimoqchisiz?", grant: 'Grantni qayerdan izlayapsiz?', local: 'Qanday universitetga?', work: 'Qaysi davlatga?' };

const SKILLS: Record<Exam, { k: string; t: string }[]> = {
  sat: [
    { k: 'math', t: 'Math' },
    { k: 'rw', t: 'Reading & Writing' },
  ],
  ielts: [
    { k: 'listening', t: 'Listening' },
    { k: 'reading', t: 'Reading' },
    { k: 'writing', t: 'Writing' },
    { k: 'speaking', t: 'Speaking' },
  ],
  cefr: [
    { k: 'listening', t: 'Listening' },
    { k: 'reading', t: 'Reading' },
    { k: 'writing', t: 'Writing' },
    { k: 'speaking', t: 'Speaking' },
  ],
};
const LEVELS = ['Endi boshlayapman', 'Asoslarini bilaman', "O'rtacha", 'Yaxshi', 'Juda kuchli'];
const WEAK: Record<Exam, { k: string; t: string }[]> = {
  sat: [
    { k: 'algebra', t: 'Algebra' },
    { k: 'advanced', t: 'Advanced Math' },
    { k: 'data', t: "Ma'lumotlar tahlili" },
    { k: 'geometry', t: 'Geometriya' },
    { k: 'reading', t: 'Matnni tushunish' },
    { k: 'grammar', t: 'Grammatika' },
    { k: 'vocab', t: "Lug'at" },
    { k: 'timing', t: 'Vaqtga ulgurish' },
  ],
  ielts: [
    { k: 'listening', t: 'Listening' },
    { k: 'reading', t: 'Reading' },
    { k: 'writing1', t: 'Writing Task 1' },
    { k: 'writing2', t: 'Writing Task 2' },
    { k: 'speaking', t: 'Speaking' },
    { k: 'grammar', t: 'Grammatika' },
    { k: 'vocab', t: "Lug'at" },
    { k: 'timing', t: 'Vaqtga ulgurish' },
  ],
  cefr: [
    { k: 'listening', t: 'Listening' },
    { k: 'reading', t: 'Reading' },
    { k: 'writing', t: 'Writing' },
    { k: 'speaking', t: 'Speaking' },
    { k: 'grammar', t: 'Grammatika' },
    { k: 'vocab', t: "Lug'at" },
    { k: 'timing', t: 'Vaqtga ulgurish' },
  ],
};
const WEAK_MAX = 4;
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
const STUDY: { k: StudyTime; t: string; at: string; s: string }[] = [
  { k: 'morning', t: 'Ertalab', at: '07:30', s: 'Kun boshida, bosh tiniq' },
  { k: 'afternoon', t: 'Kunduzi', at: '13:00', s: 'Tanaffus paytida' },
  { k: 'evening', t: 'Kechqurun', at: '19:00', s: 'Dars va ishdan keyin' },
  { k: 'night', t: 'Kechasi', at: '22:00', s: 'Hamma tinchiganda' },
];
const HEARD: { k: Heard; t: string }[] = [
  { k: 'telegram', t: 'Telegram' },
  { k: 'instagram', t: 'Instagram' },
  { k: 'friends', t: "Do'stlardan" },
  { k: 'center', t: "O'quv markazidan" },
  { k: 'youtube', t: 'YouTube' },
  { k: 'search', t: 'Google qidiruvi' },
  { k: 'other', t: 'Boshqa' },
];
/** Oldingi natija surgichi: imtihon shkalasi va boshlang'ich qiymat. */
const PREV: Record<Exam, { min: number; max: number; step: number; def: number }> = {
  sat: { min: 400, max: 1600, step: 10, def: 1100 },
  ielts: { min: 1, max: 9, step: 0.5, def: 5.5 },
  cefr: { min: 0, max: 75, step: 1, def: 45 },
};
const WEEKDAY_FULL = ['', 'dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba', 'yakshanba'];
const longDay = (d: string) => `${Number(d.slice(8, 10))}-${MONTH_NAMES[Number(d.slice(5, 7)) - 1]}, ${WEEKDAY_FULL[isoWeekday(d)]}`;
const fmtScore = (exam: Exam, v: number) => (exam === 'ielts' ? v.toFixed(1) : String(Math.round(v)));
const cefrLevelOf = (v: number) => (v >= 65 ? 'C1' : v >= 51 ? 'B2' : v >= 38 ? 'B1' : 'B1 dan past');
const fmtTarget = (exam: Exam, t: number | CefrTarget) => (typeof t === 'string' ? t : fmtScore(exam, t));
const targetScore = (t: number | CefrTarget) => (typeof t === 'string' ? cefrLevelTarget(t) : t);
const minuteWord = (m: number) => `${m} daqiqa`;

const DRAFT_KEY = 'pp.ob.draft';
const DRAFT_TTL = 2 * 3600_000;
const READY_MIN_MS = 1700;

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
function IcCheck() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

/** Daraja testini topish: Pro — reja elementidan, aks holda imtihon testlari ichidan. */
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

/** Imtihonning saqlangan javoblari (qo'shimcha yo'nalish yoki qayta kirish uchun). */
function examAnswers(p: UserProfile | null, exam: Exam): Pick<Draft, 'rating' | 'weak' | 'took' | 'prev'> {
  const e = p?.exams?.[exam];
  const prevOk = typeof e?.prevScore === 'number' && validTarget(exam, e.prevScore);
  return {
    rating: Object.fromEntries(Object.entries(e?.selfRating ?? {}).filter(([k]) => SKILLS[exam].some((s) => s.k === k))),
    weak: (e?.weak ?? []).filter((k) => WEAK[exam].some((w) => w.k === k)).slice(0, WEAK_MAX),
    took: e?.tookBefore === undefined ? null : !e.tookBefore ? 'no' : prevOk ? 'score' : 'forgot',
    prev: prevOk ? (e!.prevScore as number) : PREV[exam].def,
  };
}

function loadSavedDraft(): Draft | null {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as { at: number; d: Draft };
    if (!v?.d || Date.now() - v.at > DRAFT_TTL || !isExam(v.d.exam)) return null;
    return v.d;
  } catch {
    return null;
  }
}
const saveDraft = (d: Draft) => {
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ at: Date.now(), d }));
  } catch {
    /* noop */
  }
};
const clearDraft = () => {
  try {
    sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    /* noop */
  }
};

/** Javobga darhol izoh (kichik pufak, paydo bo'lish animatsiyasi bilan). */
function Say({ children }: { children: ReactNode }) {
  return (
    <p className="ob-say" role="status">
      <span>{children}</span>
    </p>
  );
}

export function Onboarding() {
  const nav = useNavigate();
  const { me, refresh, setExam } = useSession();
  const { handle, toast } = useApiErrorHandler();
  const [first] = useState(() => !me.onboarded);
  // kirishdagi profil: qaysi savollar allaqachon javob berilgan
  const [known] = useState<UserProfile | null>(() => me.profile ?? null);
  const [saved] = useState(loadSavedDraft);
  const [d, setD] = useState<Draft>(
    () =>
      saved ?? {
        exam: null,
        variant: 'academic',
        why: known?.why ?? null,
        where: known?.where ?? null,
        rating: {},
        weak: [],
        took: null,
        prev: PREV.sat.def,
        target: null,
        examDate: null,
        minutes: 40,
        days: [1, 2, 3, 4, 5, 6],
        studyTime: known?.studyTime ?? null,
        reminder: STUDY.find((s) => s.k === known?.studyTime)?.at ?? '19:00',
        heard: known?.heardFrom ?? null,
        inCenter: null,
      },
  );
  const dRef = useRef(d);
  dRef.current = d;
  const [step, setStep] = useState<StepId>('exam');
  const [dir, setDir] = useState<'f' | 'b'>('f');
  const [center, setCenter] = useCenterDraft();
  const [centerMe, setCenterMe] = useState<CenterMeRes | 'none' | null>(null);
  const [joined, setJoined] = useState<string | null>(null);
  const [dates, setDates] = useState<ExamDateView[]>([]);
  const [calOpen, setCalOpen] = useState(false);
  const [lockedExam, setLockedExam] = useState<Exam | null>(null);
  const [phase, setPhase] = useState<'build' | 'done'>('build');
  const [busy, setBusy] = useState(false);
  const [goal, setGoal] = useState<GoalSummary | null>(null);
  const [diag, setDiag] = useState<Diag | null>(null);
  const [plan, setPlan] = useState<PlanRes | null>(null);
  const advance = useRef<number | null>(null);
  const today = tashkentToday();
  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));

  useEffect(() => {
    if (d.exam) document.documentElement.dataset.exam = d.exam;
  }, [d.exam]);
  useEffect(() => {
    if (!d.exam) return;
    api<ExamDateView[]>(`/exam-dates?exam=${d.exam}`)
      .then(setDates)
      .catch(() => setDates([]));
  }, [d.exam]);
  // markaz qadami faqat birinchi kirishda va a'zolik bo'lmasa
  useEffect(() => {
    if (!first) return;
    api<CenterMeRes>('/center/me')
      .then(setCenterMe)
      .catch(() => setCenterMe('none'));
  }, [first]);
  useEffect(() => () => void (advance.current && clearTimeout(advance.current)), []);
  const member = centerMe && centerMe !== 'none' && centerMe.membership && (centerMe.membership.status === 'pending' || centerMe.membership.status === 'approved');
  const centerStep = first && centerMe !== 'none' && !member;

  const stepsFor = (x: Draft): StepId[] => {
    const s: StepId[] = ['exam'];
    if (!known?.why) s.push('why');
    // «qayerga» — javob «o'zim uchun» bo'lmasa (hali javob yo'q bo'lsa ham hisoblanadi: qadamlar soni kamayadi, oshmaydi)
    if (!known?.why && x.why !== 'growth') s.push('where');
    if (x.exam === 'ielts') s.push('branch');
    s.push('level', 'hard', 'before', 'target', 'date', 'time', 'when');
    if (!known?.heardFrom) s.push('heard');
    if (centerStep) s.push('center');
    s.push('ready');
    return s;
  };
  const steps = stepsFor(d);
  const idx = Math.max(0, steps.indexOf(step));
  const lastData = steps[steps.length - 2];
  const go = (s: StepId, back = false) => {
    if (advance.current) clearTimeout(advance.current);
    advance.current = null;
    setDir(back ? 'b' : 'f');
    setStep(s);
  };
  const next = () => {
    if (step === lastData) return void finish();
    go(steps[Math.min(steps.length - 1, idx + 1)]);
  };
  const prev = () => go(steps[Math.max(0, idx - 1)], true);
  /** Bitta tanlovli savol: tanlov ko'rinadi, keyin o'zi keyingi savolga o'tadi. */
  const pickAndGo = (p: Partial<Draft>) => {
    haptic('select');
    set(p);
    if (advance.current) clearTimeout(advance.current);
    const from = step;
    advance.current = window.setTimeout(() => {
      advance.current = null;
      const s = stepsFor(dRef.current);
      const i = s.indexOf(from);
      if (s[i + 1] === 'ready') return void finish();
      setDir('f');
      setStep(s[i + 1]);
    }, 260);
  };
  const canBack = idx > 0 && step !== 'ready';
  useEffect(() => backButton(canBack ? prev : step === 'exam' && me.onboarded ? () => nav(-1) : null));
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step, phase]);

  // to'lovdan qaytgan (402 → /pro) foydalanuvchi: javoblari saqlangan, oxirgi savolga qaytadi
  useEffect(() => {
    if (saved) setStep(stepsFor(saved).slice(-2)[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const marks = useMemo(() => new Map(dates.map((x) => [x.date, x.note || 'Rasmiy sana'])), [dates]);
  const official = useMemo(
    () =>
      dates
        .filter((x) => x.date > today && x.date <= addDaysStr(today, 400))
        .sort((a, b) => (a.date < b.date ? -1 : 1))
        .slice(0, 4),
    [dates, today],
  );

  const hasGoalFor = (code: Exam) => me.goals.some((g) => g.examCode === code);
  /** Tekin foydalanuvchining ikkinchi yo'nalishi — Pro kerak (server ham 402 qaytaradi). */
  const needsPro = (code: Exam) => !first && me.goals.length > 0 && !hasGoalFor(code) && !meHasExamPro(me, code);

  const pickExam = (code: Exam) => {
    haptic('tap');
    if (needsPro(code)) {
      setLockedExam(code);
      return;
    }
    setLockedExam(null);
    if (d.exam !== code) {
      set({
        exam: code,
        target: code === 'sat' ? 1400 : null,
        examDate: null,
        ...examAnswers(known, code),
        variant: code === 'ielts' && (d.why === 'work' || known?.why === 'work') ? 'general' : 'academic',
      });
    }
    if (advance.current) clearTimeout(advance.current);
    advance.current = window.setTimeout(() => {
      advance.current = null;
      setDir('f');
      setStep(stepsFor(dRef.current)[1]);
    }, 220);
  };

  /** PUT /me/profile tanasi: faqat javob berilgan (va o'zgargan) maydonlar. */
  const profilePatch = (x: Draft): Partial<UserProfile> | null => {
    const p: Partial<UserProfile> = {};
    if (x.why && x.why !== known?.why) p.why = x.why;
    if (x.where && x.why && x.why !== 'growth' && x.where !== known?.where && whereOptions(x.why).some((o) => o.k === x.where)) p.where = x.where;
    if (x.studyTime) p.studyTime = x.studyTime;
    if (x.heard && x.heard !== known?.heardFrom) p.heardFrom = x.heard;
    if (x.exam) {
      const code = x.exam;
      const e: { selfRating?: Record<string, number>; weak?: string[]; tookBefore?: boolean; prevScore?: number | null } = {};
      const rating = Object.fromEntries(Object.entries(x.rating).filter(([k]) => SKILLS[code].some((s) => s.k === k)));
      if (Object.keys(rating).length) e.selfRating = rating;
      if (x.weak.length) e.weak = x.weak.slice(0, WEAK_MAX);
      if (x.took) {
        e.tookBefore = x.took !== 'no';
        e.prevScore = x.took === 'score' ? x.prev : null;
      }
      if (Object.keys(e).length) {
        const exams: NonNullable<UserProfile['exams']> = {};
        exams[code] = e;
        p.exams = exams;
      }
    }
    return Object.keys(p).length ? p : null;
  };

  const finish = async () => {
    const x = dRef.current;
    if (!x.exam || x.target === null || !x.examDate) return;
    const exam = x.exam;
    setDir('f');
    setPhase('build');
    setStep('ready');
    const started = Date.now();
    try {
      if (centerStep && x.inCenter && centerDraftOk(center) && !joined) {
        await joinCenter(center);
        setJoined(center.center?.name ?? null);
      }
      const patch = profilePatch(x);
      // profil — qo'shimcha ma'lumot: xatosi maqsad yaratishni to'xtatmaydi
      const saveProfile = patch ? api('/me/profile', { method: 'PUT', body: patch }).catch(() => null) : Promise.resolve(null);
      const baseline: GoalBaseline = x.took === 'score' && validTarget(exam, x.prev) ? { type: 'score', value: x.prev } : { type: 'unknown' };
      const body: CreateGoalsReq = {
        examCode: exam,
        variant: exam === 'ielts' ? x.variant : undefined,
        target: x.target,
        examDate: x.examDate,
        minutesPerDay: x.minutes,
        studyDays: x.days,
        reminderAt: x.reminder,
        baseline,
      };
      const r = await api<CreateGoalsRes>('/goals', { body });
      await saveProfile;
      const g = r.goals[0];
      clearDraft();
      setGoal(g);
      setExam(exam);
      void refresh().catch(() => undefined);
      const found = await findDiagnostic(g).catch(() => ({ diag: null, plan: null }));
      setDiag(found.diag);
      setPlan(found.plan);
      const wait = READY_MIN_MS - (Date.now() - started);
      if (wait > 0) await new Promise((res) => setTimeout(res, wait));
      haptic('success');
      setPhase('done');
    } catch (e) {
      if (e instanceof ApiError && e.status === 402 && e.code === 'direction_pro') {
        // javoblar saqlanadi: Pro olingach shu yerga qaytsa, oxirgi savoldan davom etadi
        saveDraft(x);
        const to = (e.details as { exam?: string } | undefined)?.exam;
        nav(`/pro?exam=${isExam(to) ? to : exam}`, { replace: true });
        return;
      }
      setDir('b');
      setStep(stepsFor(x).slice(-2)[0]);
      handle(e);
    }
  };

  const startPlacement = async () => {
    if (!diag) return;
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

  const exam = d.exam;
  const examLabel = exam === 'ielts' ? `IELTS ${d.variant === 'academic' ? 'Academic' : 'General Training'}` : exam ? EXAM_NAME[exam] : '';
  const skills = exam ? SKILLS[exam] : [];
  const daysLeft = d.examDate ? diffDays(today, d.examDate) : null;
  const ratedAll = skills.length > 0 && skills.every((s) => d.rating[s.k]);
  const weakTitle = (k: string) => (exam ? WEAK[exam].find((w) => w.k === k)?.t ?? k : k);
  /** Eng qiyin: tanlangan birinchi mavzu, bo'lmasa eng past baholangan bo'lim. */
  const hardest = (): string | null => {
    if (d.weak.length) return d.weak.slice(0, 2).map(weakTitle).join(', ');
    const rated = skills.filter((s) => d.rating[s.k]);
    if (rated.length < 2) return null;
    const low = rated.reduce((a, b) => (d.rating[b.k] < d.rating[a.k] ? b : a));
    return rated.every((s) => d.rating[s.k] === d.rating[low.k]) ? null : low.t;
  };

  const foot = (ok: boolean, opts: { skip?: () => void; label?: string } = {}) => (
    <div className="ob-foot">
      <button type="button" className="btn btn-ink btn-block ob-cta" disabled={!ok} onClick={next}>
        {opts.label ?? (step === lastData ? 'Profilni tayyorlash' : 'Davom etish')}
        <IcArrow />
      </button>
      {opts.skip && (
        <button type="button" className="ob-later" onClick={opts.skip}>
          O'tkazib yuborish
        </button>
      )}
    </div>
  );
  const skipFoot = (onSkip: () => void) => (
    <div className="ob-foot">
      <button type="button" className="ob-later" onClick={onSkip}>
        O'tkazib yuborish
      </button>
    </div>
  );

  const levelSay = () => {
    const rated = skills.filter((s) => d.rating[s.k]);
    if (rated.length < 2) return null;
    const hi = rated.reduce((a, b) => (d.rating[b.k] > d.rating[a.k] ? b : a));
    const lo = rated.reduce((a, b) => (d.rating[b.k] < d.rating[a.k] ? b : a));
    if (d.rating[hi.k] === d.rating[lo.k]) return "Hamma bo'lim bir xil — daraja testi aniq rasmni ko'rsatadi.";
    return (
      <>
        Kuchli tomoningiz — <b>{hi.t}</b>. <b>{lo.t}</b> ustida ko'proq ishlaymiz.
      </>
    );
  };
  const hardSay = () => {
    if (!d.weak.length) {
      const h = hardest();
      return h ? (
        <>
          O'z bahongizga ko'ra eng zaif joy — <b>{h}</b>.
        </>
      ) : null;
    }
    if (d.weak.length >= 3) return `${d.weak.length} ta yo'nalish — bosqichma-bosqich, bittadan hal qilamiz.`;
    return (
      <>
        <b>{weakTitle(d.weak[0])}</b> — ko'pchilik uchun ham qiyin. Daraja testi qayerdan boshlashni ko'rsatadi.
      </>
    );
  };
  const beforeSay = () => {
    if (!exam || !d.took) return null;
    if (d.took === 'no') return 'Birinchi marta — xavotir olmang, formatni bosqichma-bosqich o\'rganamiz.';
    if (d.took === 'forgot') return "Mayli — daraja testi hozirgi darajangizni o'zi ko'rsatadi.";
    return (
      <>
        <b>{fmtScore(exam, d.prev)}</b>
        {exam === 'cefr' ? ` (${cefrLevelOf(d.prev)})` : ''} — boshlang'ich nuqta. Maqsadni shundan yuqoriga qo'yamiz.
      </>
    );
  };
  const targetSay = () => {
    if (!exam || d.target === null) return null;
    const t = targetScore(d.target);
    if (d.took === 'score') {
      const gap = t - d.prev;
      if (gap <= 0) return 'Bu natijaga allaqachon erishgansiz — balandroq maqsad qo\'yish mumkin.';
      return (
        <>
          Oldingi natijadan <b>+{fmtScore(exam, gap)}</b> {exam === 'ielts' ? 'band' : 'ball'} — reja shu farqqa qarab tuziladi.
        </>
      );
    }
    if (exam === 'cefr') return `${d.target} sertifikati uchun 0–75 shkalada kamida ${t} ball kerak.`;
    if (exam === 'ielts') return t >= 8 ? "Juda yuqori maqsad — har bir bo'lim mukammal bo'lishi kerak." : t >= 7 ? 'Kuchli natija — top universitetlar va grantlar uchun.' : t >= 6 ? "Ko'p universitetlar bakalavr uchun so'raydigan ball." : "Yaxshi start — tayyorlov kurslari va kollejlar uchun.";
    return t >= 1500 ? 'Top universitetlar darajasi — har bir savol muhim.' : t >= 1400 ? 'Kuchli natija — grantlar uchun raqobatbardosh.' : t >= 1200 ? "O'rtachadan yuqori — ko'p universitetlarga yo'l ochadi." : 'Yaxshi start — bosqichma-bosqich oshiramiz.';
  };
  const dateSay = () => {
    if (daysLeft === null) return null;
    const s = daysLeft <= 30 ? 'qisqa muddat, jadal rejaga o\'tamiz.' : daysLeft <= 120 ? 'yetarli, rejamiz shunga moslanadi.' : 'bemalol — har kuni oz-ozdan tayyorlanamiz.';
    return (
      <>
        <b>{daysLeft} kun</b> — {s}
      </>
    );
  };
  const weekHours = Math.round((d.days.length * d.minutes) / 6) / 10;
  const totalHours = daysLeft ? Math.round(((daysLeft * d.days.length) / 7) * (d.minutes / 60)) : null;

  const whyNow = d.why ?? known?.why ?? null;
  const whereNow = d.where ?? known?.where ?? null;
  const whyLine = whyNow ? [WHY.find((w) => w.k === whyNow)?.t, whyNow !== 'growth' && whereNow && whereNow !== 'undecided' ? whereOptions(whyNow).find((o) => o.k === whereNow)?.t : null].filter(Boolean).join(', ') : null;
  const summary = () => {
    if (!exam || d.target === null) return null;
    const h = hardest();
    return { h, t: fmtTarget(exam, d.target) };
  };

  return (
    <div className={`screen no-tab ob ob-s-${step}`}>
      <div className="ob-top">
        {canBack ? (
          <button type="button" className="ob-back" onClick={() => (haptic('select'), prev())} aria-label="Oldingi savol">
            <IcBack />
          </button>
        ) : step === 'exam' && me.onboarded ? (
          <button type="button" className="ob-back" onClick={() => nav(-1)} aria-label="Orqaga">
            <IcBack />
          </button>
        ) : (
          <span className="ob-logo" aria-hidden>
            <LogoMark size={30} />
          </span>
        )}
        <div className="ob-prog" role="progressbar" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={idx + 1} aria-label={`${idx + 1}-savol, jami ${steps.length}`}>
          <i style={{ width: `${step === 'ready' ? 100 : Math.max(6, ((idx + 1) / steps.length) * 100)}%` }} />
        </div>
        <span className="ob-count tnum">
          {Math.min(idx + 1, steps.length)}/{steps.length}
        </span>
      </div>

      <div key={step === 'ready' ? `ready-${phase}` : step} className={`ob-body ${dir}`}>
        {step === 'exam' && (
          <>
            <header className="ob-h">
              <small>{first ? `Salom, ${me.firstName ?? "do'stim"}! Bir daqiqalik tanishuv` : "Yangi yo'nalish"}</small>
              <h1>Qaysi imtihonga tayyorlanasiz?</h1>
              <p>Bir nechta qisqa savol — javoblaringizga qarab reja tuzamiz. Oxirida bepul daraja testi.</p>
            </header>
            <div className="ob-bento ob-pick">
              {EXAMS.map((code) => {
                const b = EXAM_BLOCKS[code];
                return (
                  <button key={code} type="button" className={`ob-ex ${code}${d.exam === code || lockedExam === code ? ' on' : ''}`} onClick={() => pickExam(code)}>
                    <span className="cap">{hasGoalFor(code) && !first ? 'Sizda faol' : b.cap}</span>
                    <span className="t">{b.title}</span>
                    <span className="s">{b.sub}</span>
                  </button>
                );
              })}
            </div>
            {lockedExam ? (
              <>
                <div className="ob-lock" role="status">
                  <b>{EXAM_NAME[lockedExam]} — alohida Pro</b>
                  <span>Tekin rejada bitta yo'nalish. Har bir qo'shimcha imtihon alohida ochiladi, ikkinchisiga chegirma bilan.</span>
                </div>
                <div className="ob-foot">
                  <button type="button" className="btn btn-primary btn-block" onClick={() => nav(`/pro?exam=${lockedExam}`)}>
                    {EXAM_NAME[lockedExam]} Pro'ni ko'rish
                  </button>
                </div>
              </>
            ) : (
              !first && me.goals.length > 0 && <p className="ob-fine">Har bir yo'nalishga alohida daraja testi va reja tuziladi.</p>
            )}
          </>
        )}

        {step === 'why' && (
          <>
            <header className="ob-h">
              <small>{exam ? EXAM_NAME[exam] : ''}</small>
              <h1>Nega tayyorlanyapsiz?</h1>
              <p>Maqsadingizga qarab maslahat va mashqlarni moslaymiz.</p>
            </header>
            <div className="ob-tiles ob-pick" role="radiogroup" aria-label="Maqsad">
              {WHY.map((w) => (
                <button key={w.k} type="button" role="radio" aria-checked={d.why === w.k} className={`ob-tile${d.why === w.k ? ' on' : ''}${w.k === 'growth' ? ' wide' : ''}`} onClick={() => pickAndGo({ why: w.k, where: w.k === d.why ? d.where : null })}>
                  <b>{w.t}</b>
                  <small>{w.s}</small>
                  <span className="ob-tick" aria-hidden>
                    <IcCheck />
                  </span>
                </button>
              ))}
            </div>
          </>
        )}

        {step === 'where' && d.why && (
          <>
            <header className="ob-h">
              <small>{WHY_SAY[d.why]}</small>
              <h1>{WHERE_TITLE[d.why] ?? 'Qayerga?'}</h1>
              <p>Ixtiyoriy savol. Talablar va muddatlar haqida maslahatlarni shunga qarab beramiz.</p>
            </header>
            <div className="ob-tiles ob-pick" role="radiogroup" aria-label="Yo'nalish">
              {whereOptions(d.why).map((o, i, all) => (
                <button key={o.k} type="button" role="radio" aria-checked={d.where === o.k} className={`ob-tile sm${d.where === o.k ? ' on' : ''}${all.length % 2 === 1 && i === all.length - 1 ? ' wide' : ''}`} onClick={() => pickAndGo({ where: o.k })}>
                  <b>{o.t}</b>
                  {o.s && <small>{o.s}</small>}
                  <span className="ob-tick" aria-hidden>
                    <IcCheck />
                  </span>
                </button>
              ))}
            </div>
            {skipFoot(() => (set({ where: null }), next()))}
          </>
        )}

        {step === 'branch' && exam === 'ielts' && (
          <>
            <header className="ob-h">
              <small>IELTS</small>
              <h1>Qaysi modul?</h1>
              <p>Reading va Writing topshiriqlari modulga qarab farq qiladi.</p>
            </header>
            <div className="stack8 ob-pick" role="radiogroup" aria-label="IELTS moduli">
              {(['academic', 'general'] as const).map((v) => (
                <button key={v} type="button" role="radio" aria-checked={d.variant === v} className={`opt${d.variant === v ? ' on' : ''}`} onClick={() => pickAndGo({ variant: v })}>
                  <span>
                    <b>{v === 'academic' ? 'Academic' : 'General Training'}</b>
                    <small>{v === 'academic' ? "Universitetga o'qishga kirish uchun" : 'Ish va migratsiya uchun'}</small>
                  </span>
                  <span className="radio" />
                </button>
              ))}
            </div>
          </>
        )}

        {step === 'level' && exam && (
          <>
            <header className="ob-h">
              <small>O'z bahongiz</small>
              <h1>Hozir qaysi bo'limda qandaysiz?</h1>
              <p>Aniq bo'lishi shart emas — sezganingizcha belgilang. Daraja testi keyin aniqlaydi.</p>
            </header>
            <div className="ob-rates ob-pick">
              {skills.map((s) => {
                const v = d.rating[s.k] ?? 0;
                return (
                  <div key={s.k} className="ob-rate">
                    <div className="ob-rate-h">
                      <b>{s.t}</b>
                      <span className={v ? 'on' : ''}>{v ? LEVELS[v - 1] : 'Belgilang'}</span>
                    </div>
                    <div className="ob-seg" role="radiogroup" aria-label={s.t}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          role="radio"
                          aria-checked={v === n}
                          aria-label={`${n} — ${LEVELS[n - 1]}`}
                          className={n <= v ? 'on' : ''}
                          onClick={() => (haptic('select'), setD((x) => ({ ...x, rating: { ...x.rating, [s.k]: n } })))}
                        >
                          <span className="tnum">{n}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
            {levelSay() && <Say>{levelSay()}</Say>}
            {foot(ratedAll, { skip: () => (set({ rating: {} }), next()) })}
          </>
        )}

        {step === 'hard' && exam && (
          <>
            <header className="ob-h">
              <small>Qiyinchiliklar</small>
              <h1>Sizga nima eng qiyin?</h1>
              <p>{WEAK_MAX} tagacha tanlang. Daraja testidan keyin aniq ro'yxat chiqadi.</p>
            </header>
            <div className="ob-chips ob-pick" role="group" aria-label="Eng qiyin bo'limlar">
              {WEAK[exam].map((w) => {
                const on = d.weak.includes(w.k);
                const full = !on && d.weak.length >= WEAK_MAX;
                return (
                  <button
                    key={w.k}
                    type="button"
                    aria-pressed={on}
                    disabled={full}
                    className={`ob-chip${on ? ' on' : ''}`}
                    onClick={() => (haptic('select'), setD((x) => ({ ...x, weak: on ? x.weak.filter((k) => k !== w.k) : [...x.weak, w.k] })))}
                  >
                    {on && <IcCheck />}
                    {w.t}
                  </button>
                );
              })}
            </div>
            {hardSay() && <Say>{hardSay()}</Say>}
            {foot(d.weak.length > 0, { skip: () => (set({ weak: [] }), next()) })}
          </>
        )}

        {step === 'before' && exam && (
          <>
            <header className="ob-h">
              <small>Tajriba</small>
              <h1>Oldin {EXAM_NAME[exam]} topshirganmisiz?</h1>
              <p>Sinov (mock) natijasi ham bo'ladi.</p>
            </header>
            <div className="stack8 ob-pick" role="radiogroup" aria-label="Oldingi natija">
              {(
                [
                  ['no', "Yo'q, birinchi marta", 'Formatni noldan o\'rganamiz'],
                  ['score', 'Ha, natijam bor', 'Ballni belgilaysiz'],
                  ['forgot', 'Ha, lekin natijam esimda yo\'q', 'Daraja testi aniqlaydi'],
                ] as const
              ).map(([k, t, s]) => (
                <button key={k} type="button" role="radio" aria-checked={d.took === k} className={`opt${d.took === k ? ' on' : ''}`} onClick={() => (haptic('select'), set({ took: k }))}>
                  <span>
                    <b>{t}</b>
                    <small>{s}</small>
                  </span>
                  <span className="radio" />
                </button>
              ))}
            </div>
            {d.took === 'score' && (
              <div className="ob-card center ob-pop">
                <div className="big-num tnum">
                  {fmtScore(exam, d.prev)}
                  {exam === 'cefr' && <small> {cefrLevelOf(d.prev)}</small>}
                </div>
                <Slider min={PREV[exam].min} max={PREV[exam].max} step={PREV[exam].step} value={d.prev} onChange={(v) => set({ prev: v })} ariaLabel="Oldingi natija" />
                <div className="ob-scale">
                  <span>{fmtScore(exam, PREV[exam].min)}</span>
                  <span>{fmtScore(exam, PREV[exam].max)}</span>
                </div>
              </div>
            )}
            {beforeSay() && <Say>{beforeSay()}</Say>}
            {foot(d.took !== null, { skip: () => (set({ took: null }), next()) })}
          </>
        )}

        {step === 'target' && exam && (
          <>
            <header className="ob-h">
              <small>{examLabel}</small>
              <h1>Qaysi natijani maqsad qilasiz?</h1>
              <p>Reja va kunlik vazifalar shu maqsadga qarab tuziladi. Keyin profilda o'zgartirish mumkin.</p>
            </header>
            {exam === 'sat' && (
              <div className="ob-card center">
                <div className="big-num tnum">{typeof d.target === 'number' ? d.target : 1400}</div>
                <Slider min={1000} max={1600} step={10} value={typeof d.target === 'number' ? d.target : 1400} onChange={(v) => set({ target: v })} ariaLabel="Maqsad ball" />
                <div className="ob-scale">
                  <span>1000</span>
                  <span>1600</span>
                </div>
                <div className="ob-step10">
                  <button type="button" className="btn btn-well btn-sm" disabled={typeof d.target === 'number' && d.target <= 1000} onClick={() => (haptic('select'), set({ target: Math.max(1000, (typeof d.target === 'number' ? d.target : 1400) - 10) }))} aria-label="10 ball kamaytirish">
                    −10
                  </button>
                  <button type="button" className="btn btn-well btn-sm" disabled={typeof d.target === 'number' && d.target >= 1600} onClick={() => (haptic('select'), set({ target: Math.min(1600, (typeof d.target === 'number' ? d.target : 1400) + 10) }))} aria-label="10 ball oshirish">
                    +10
                  </button>
                </div>
              </div>
            )}
            {exam === 'ielts' && (
              <div className="ob-bands ob-pick" role="radiogroup" aria-label="Maqsad band">
                {[5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9].map((b) => (
                  <button key={b} type="button" role="radio" aria-checked={d.target === b} className={`ob-band tnum${d.target === b ? ' on' : ''}`} onClick={() => (haptic('select'), set({ target: b }))}>
                    {b.toFixed(1)}
                  </button>
                ))}
              </div>
            )}
            {exam === 'cefr' && (
              <div className="ob-levels ob-pick" role="radiogroup" aria-label="Maqsad daraja">
                {CEFR_TARGETS.map((l) => (
                  <button key={l.level} type="button" role="radio" aria-checked={d.target === l.level} className={`ob-lvl${d.target === l.level ? ' on' : ''}`} onClick={() => (haptic('select'), set({ target: l.level }))}>
                    <b>{l.level}</b>
                    <span>{l.hint}</span>
                    <small className="tnum">{l.range}</small>
                  </button>
                ))}
              </div>
            )}
            {targetSay() && <Say>{targetSay()}</Say>}
            {foot(d.target !== null)}
          </>
        )}

        {step === 'date' && (
          <>
            <header className="ob-h">
              <small>{examLabel}</small>
              <h1>Imtihon qachon?</h1>
              <p>{official.length ? "Rasmiy sanalardan birini tanlang yoki o'zingiz belgilang." : "Taxminiy sanani tanlang — keyin profilda o'zgartirish mumkin."}</p>
            </header>
            {official.length > 0 ? (
              <div className="stack8 ob-pick" role="radiogroup" aria-label="Rasmiy sanalar">
                {official.map((x) => (
                  <button key={x.date} type="button" role="radio" aria-checked={d.examDate === x.date} className={`opt ob-date${d.examDate === x.date ? ' on' : ''}`} onClick={() => (haptic('select'), set({ examDate: x.date }))}>
                    <span>
                      <b>{longDay(x.date)}</b>
                      <small>
                        {x.note || 'Rasmiy sana'} · {diffDays(today, x.date)} kun qoldi
                      </small>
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
              <Calendar value={d.examDate} onChange={(x) => set({ examDate: x })} marks={marks} min={addDaysStr(today, 1)} max={addDaysStr(today, 400)} />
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
            {dateSay() && <Say key={d.examDate}>{dateSay()}</Say>}
            {foot(!!d.examDate)}
          </>
        )}

        {step === 'time' && (
          <>
            <header className="ob-h">
              <small>Jadval</small>
              <h1>Kuniga qancha vaqt ajratasiz?</h1>
              <p>Kunlik vazifalar shu vaqtga sig'adigan qilib beriladi.</p>
            </header>
            <div className="ob-pace ob-pick" role="radiogroup" aria-label="Kuniga necha daqiqa">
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
            {d.days.length > 0 && (
              <Say key={`${d.minutes}-${d.days.length}`}>
                Haftasiga {d.days.length} kun · taxminan <b>{weekHours} soat</b>
                {totalHours ? ` — imtihongacha jami ${totalHours} soatga yaqin tayyorgarlik.` : '.'}
              </Say>
            )}
            {foot(d.days.length > 0)}
          </>
        )}

        {step === 'when' && (
          <>
            <header className="ob-h">
              <small>Jadval</small>
              <h1>Qaysi vaqtda o'qish qulay?</h1>
              <p>Botdagi kunlik eslatmani shu vaqtga qo'yamiz.</p>
            </header>
            <div className="ob-tiles ob-pick" role="radiogroup" aria-label="O'qish vaqti">
              {STUDY.map((s) => (
                <button key={s.k} type="button" role="radio" aria-checked={d.studyTime === s.k} className={`ob-tile ob-when${d.studyTime === s.k ? ' on' : ''}`} onClick={() => (haptic('select'), set({ studyTime: s.k, reminder: s.at }))}>
                  <span className="at tnum">{s.at}</span>
                  <b>{s.t}</b>
                  <small>{s.s}</small>
                </button>
              ))}
            </div>
            {d.studyTime && (
              <div className="ob-pop">
                <TimeField label="Botda eslatma" sub="Har kuni shu soatda bugungi vazifalar keladi" value={d.reminder} onChange={(v) => set({ reminder: v })} />
              </div>
            )}
            {foot(!!d.studyTime)}
          </>
        )}

        {step === 'heard' && (
          <>
            <header className="ob-h">
              <small>Oxirgi savollardan biri</small>
              <h1>PrepPoint haqida qayerdan eshitdingiz?</h1>
              <p>Ixtiyoriy. Shunda ko'proq odamga yetib boramiz.</p>
            </header>
            <div className="ob-chips big ob-pick" role="radiogroup" aria-label="Qayerdan eshitdingiz">
              {HEARD.map((h) => (
                <button key={h.k} type="button" role="radio" aria-checked={d.heard === h.k} className={`ob-chip${d.heard === h.k ? ' on' : ''}`} onClick={() => pickAndGo({ heard: h.k })}>
                  {d.heard === h.k && <IcCheck />}
                  {h.t}
                </button>
              ))}
            </div>
            {skipFoot(() => (set({ heard: null }), next()))}
          </>
        )}

        {step === 'center' && (
          <>
            <header className="ob-h">
              <small>O'quv markazi</small>
              <h1>O'quv markazida o'qiysizmi?</h1>
              <p>PrepPoint bilan hamkor markaz o'quvchilari markaz orqali 30 kunlik Pro olishi mumkin.</p>
            </header>
            <div className="stack8 ob-pick" role="radiogroup" aria-label="O'quv markazi">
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
            {foot(d.inCenter === false || (d.inCenter === true && centerDraftOk(center)))}
          </>
        )}

        {step === 'ready' && phase === 'build' && exam && (
          <section className="ob-build" aria-live="polite">
            <h1>Profilingiz tayyorlanmoqda…</h1>
            <div className="ob-build-bar" aria-hidden>
              <i />
            </div>
            <ul className="ob-check">
              <li>
                <span className="ob-tk" aria-hidden>
                  <IcCheck />
                </span>
                Maqsad: {examLabel}
                {d.target !== null ? `, ${fmtTarget(exam, d.target)}` : ''}
              </li>
              <li>
                <span className="ob-tk" aria-hidden>
                  <IcCheck />
                </span>
                Muddat: {daysLeft ?? '—'} kun
              </li>
              <li>
                <span className="ob-tk" aria-hidden>
                  <IcCheck />
                </span>
                Jadval: kuniga {minuteWord(d.minutes)}, eslatma soat {d.reminder} da
              </li>
              <li>
                <span className="ob-tk" aria-hidden>
                  <IcCheck />
                </span>
                Daraja testi tanlanmoqda
              </li>
            </ul>
          </section>
        )}

        {step === 'ready' && phase === 'done' && goal && exam && (
          <>
            <section className={`ob-sum ${exam}`} aria-labelledby="ob-sum-t">
              <span className="ob-free">Profilingiz tayyor</span>
              <h1 id="ob-sum-t">{examLabel}</h1>
              <div className="ob-sum-k">
                <div>
                  <b className="tnum">{d.target !== null ? fmtTarget(exam, d.target) : goal.target}</b>maqsad
                </div>
                <div>
                  <b className="tnum">{goal.daysLeft}</b>kun qoldi
                </div>
                <div>
                  <b className="tnum">{d.minutes}</b>daqiqa kuniga
                </div>
              </div>
              {whyLine && (
                <p className="ob-sum-h">
                  Maqsad: <b>{whyLine}</b>
                </p>
              )}
              {summary()?.h && (
                <p className="ob-sum-h">
                  Eng qiyin: <b>{summary()!.h}</b>
                </p>
              )}
            </section>

            <section className="ob-next" aria-label="Keyingi qadam">
              <b>Endi darajangizni aniqlaymiz</b>
              <span>{diag ? `${diag.minutes} daqiqa${diag.questions ? ` · ${diag.questions} savol` : ''} · bepul` : "Bu yo'nalish uchun daraja testi tez orada qo'shiladi. Hozircha lug'at va mashqlardan boshlang."}</span>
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
                  <li>Kuniga bir nechta mashq</li>
                  <li>Botda kunlik savol</li>
                </ul>
              </div>
              <div className="ob-tier pro">
                <b>Pro{meHasExamPro(me, exam) ? ' · sizda faol' : ''}</b>
                <ul>
                  <li>Test natijasi va bo'limlar tahlili</li>
                  <li>Imtihongacha shaxsiy reja</li>
                  <li>Cheksiz mashq va mock, izohlar bilan</li>
                </ul>
              </div>
            </section>
            {diag && (
              <p className="ob-fine">
                {meHasExamPro(me, exam)
                  ? `Natija va shaxsiy reja test tugashi bilan tayyor bo'ladi${plan && !plan.locked && plan.items.length ? ` — rejada ${plan.items.filter((i) => i.kind === 'mock').length} ta mock bor` : ''}.`
                  : "Test bepul. Natija va shaxsiy reja Pro bilan ochiladi — testdan keyin o'zingiz qaror qilasiz."}
              </p>
            )}

            <div className="ob-foot">
              {diag ? (
                <>
                  <button type="button" className="btn btn-primary btn-block" disabled={busy} onClick={startPlacement}>
                    {diag.resume ? 'Daraja testini davom ettirish' : 'Daraja testini boshlash'}
                  </button>
                  <button type="button" className="ob-later" onClick={() => nav('/', { replace: true })}>
                    Keyinroq, bosh sahifaga
                  </button>
                </>
              ) : (
                <button type="button" className="btn btn-primary btn-block" onClick={() => nav('/', { replace: true })}>
                  Bosh sahifaga
                </button>
              )}
            </div>
          </>
        )}
      </div>
      {toast}
    </div>
  );
}
