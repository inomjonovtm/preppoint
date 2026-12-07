import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { AttemptRes, AttemptView, QuestionPublic, ResultView, SectionPublic } from '@marra/shared';
import { ApiError, api } from '../../api';
import { backButton, closingConfirmation, haptic } from '../../telegram';
import { ErrorBox, Spinner, useApiErrorHandler } from '../../components/ui';
import { Sheet } from '../../components/controls';
import { readStore, useMedia, writeStore } from '../../hooks';
import { QuestionView, isAnswered, keyAnswer } from './Question';
import { HighlightText } from './Passage';
import { AudioOnce, ImageZoom } from './Media';
import { ReportButton } from '../../components/learn';
import { BreakScreen, StepIntro, StepList, StepRail, clock, stepLabel, stepTitle } from './Flow';
import { SpeakingFlow, isTimedSpeaking } from './SpeakingFlow';
import './player.css';

type Flat = { q: QuestionPublic; s: SectionPublic };
const SAVE_MS = 5000;
/**
 * Qurilmada saqlanadigan holat (urinish bo'yicha): belgilangan savollar, joriy savol (ketma-ket testda — har bosqich
 * uchun alohida), matndagi belgilar.
 */
const K = {
  flags: (a: string) => `marra.flags.${a}`,
  pos: (a: string, step?: number) => (step === undefined ? `marra.pos.${a}` : `marra.pos.${a}.${step}`),
  hl: (a: string, s: string) => `marra.hl.${a}.${s}`,
  split: 'marra.split',
};

function clearLocal(attemptId: string) {
  const pre = [`marra.pos.${attemptId}.`, `marra.hl.${attemptId}.`, `marra.spk.${attemptId}.`, `marra.notes.${attemptId}.`, `marra.heard.${attemptId}.`, `marra.heardn.${attemptId}.`];
  try {
    for (const k of Object.keys(localStorage)) if (k === K.flags(attemptId) || k === K.pos(attemptId) || pre.some((p) => k.startsWith(p))) localStorage.removeItem(k);
  } catch {
    /* noop */
  }
}

function JumpList({ label, list, onJump }: { label: string; list: Flat[]; onJump: (id: string) => void }) {
  const shown = list.slice(0, 18);
  return (
    <div className="stack8" style={{ gap: 6 }}>
      <div className="small" style={{ fontWeight: 700 }}>{label}</div>
      <div className="pl-jump">
        {shown.map((f) => (
          <button key={f.q.id} type="button" onClick={() => onJump(f.q.id)}>{f.q.n}</button>
        ))}
        {list.length > shown.length && <span className="small mut">+{list.length - shown.length}</span>}
      </div>
    </div>
  );
}

export function Player() {
  const { attemptId = '' } = useParams();
  const nav = useNavigate();
  const { handle, toast, show } = useApiErrorHandler();
  const wide = useMedia('(min-width: 900px)');
  const [a, setA] = useState<AttemptView | null>(null);
  const aRef = useRef<AttemptView | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [gone, setGone] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const dirty = useRef<Set<string>>(new Set());
  const autoFailed = useRef(false);
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const [i, setI] = useState(() => readStore<number>(K.pos(attemptId), 0));
  const [flags, setFlags] = useState<Set<string>>(() => new Set(readStore<string[]>(K.flags(attemptId), [])));
  const [tab, setTab] = useState<'passage' | 'question'>('question');
  const [sheet, setSheet] = useState<null | 'grid' | 'submit' | 'exit'>(null);
  const [zoom, setZoom] = useState<{ src: string; alt: string } | null>(null);
  const [split, setSplit] = useState(() => readStore<number>(K.split, 50));
  const [typing, setTyping] = useState(false);
  const [offset, setOffset] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [submitting, setSubmitting] = useState(false);
  // ketma-ket test: bosqichni yopish, keyingi bo'lim ekrani, ijro etilayotgan audio
  const [advancing, setAdvancing] = useState(false);
  const advRef = useRef(false);
  const [intro, setIntro] = useState(false);
  const [playing, setPlaying] = useState<string | null>(null);
  const finished = useRef(false);
  const qPane = useRef<HTMLElement>(null);
  const main = useRef<HTMLDivElement>(null);

  const goResult = useCallback(
    (id: string) => {
      finished.current = true;
      closingConfirmation(false);
      clearLocal(id);
      nav(`/result/${id}`, { replace: true });
    },
    [nav],
  );

  /** Yangi holat: bosqich almashsa — javoblar serverdan, joriy savol shu bosqich bo'yicha; aks holda saqlanmagan javoblar qoladi. */
  const applyView = useCallback((r: AttemptView, transition: boolean) => {
    const prev = aRef.current;
    const stepChanged = !prev || (r.flow?.step ?? null) !== (prev.flow?.step ?? null);
    aRef.current = r;
    setA(r);
    setOffset(Date.parse(r.serverNow) - Date.now());
    if (stepChanged) {
      dirty.current = new Set();
      setAnswers(r.answers ?? {});
      autoFailed.current = false;
      if (r.flow && r.format !== 'standard') setI(readStore<number>(K.pos(r.id, r.flow.step), 0));
      setIntro(!!prev && transition && r.flow?.phase === 'section');
      setPlaying(null);
    } else {
      setAnswers((x) => {
        const keep: Record<string, unknown> = {};
        dirty.current.forEach((k) => (keep[k] = x[k]));
        return { ...(r.answers ?? {}), ...keep };
      });
    }
  }, []);

  const load = useCallback(
    async (first: boolean) => {
      try {
        const r = await api<AttemptRes>(`/attempts/${attemptId}`);
        if (r.status === 'submitted') return goResult((r as ResultView).attemptId);
        applyView(r, !first);
        if (first) closingConfirmation(true);
      } catch (e) {
        if (e instanceof ApiError && e.code === 'abandoned') {
          finished.current = true;
          closingConfirmation(false);
          setGone(e.message);
        } else if (first) setErr((e as Error).message);
        else show((e as Error).message);
      }
    },
    [attemptId, goResult, applyView, show],
  );

  const loadRef = useRef(load);
  loadRef.current = load;
  useEffect(() => {
    void loadRef.current(true);
    return () => closingConfirmation(false);
  }, [attemptId]);

  // imtihon rangi (CEFR — qora) test davomida
  const examCode = a?.examCode;
  useEffect(() => {
    if (!examCode) return;
    const root = document.documentElement;
    const prev = root.dataset.exam;
    root.dataset.exam = examCode;
    return () => {
      if (prev) root.dataset.exam = prev;
    };
  }, [examCode]);

  const flow = a && a.format !== 'standard' ? a.flow : null;
  const seq = !!flow;
  const onBreak = flow?.phase === 'break';
  const flat: Flat[] = useMemo(() => (a ? a.sections.flatMap((s) => s.questions.map((q) => ({ q, s }))) : []), [a]);
  const idx = Math.max(0, Math.min(i, flat.length - 1));
  const guided = seq && !onBreak && flat.length > 0 && flat.every((f) => isTimedSpeaking(f.q));

  // ── Avtosaqlash: o'zgargan javoblar 5 soniyada bir, sahifa yashirilganda va savol almashganda ──
  // saqlashlar ketma-ket: bir vaqtda ikki PUT bo'lmasin, yakunlash oxirgisini kutsin
  const chain = useRef<Promise<boolean>>(Promise.resolve(true));
  const saveNow = useCallback(async () => {
    const cur = aRef.current;
    if (!cur || !dirty.current.size || finished.current) return true;
    const keys = [...dirty.current];
    const payload = Object.fromEntries(keys.map((k) => [k, answersRef.current[k]]));
    dirty.current = new Set();
    try {
      await api(`/attempts/${cur.id}/answers`, { method: 'PUT', body: { answers: payload } });
      return true;
    } catch (e) {
      if (e instanceof ApiError && e.code === 'finished') {
        goResult(cur.id);
        return false;
      }
      // ketma-ket test: bo'lim yopilgan yoki tanaffus — server o'zi keyingi bosqichga o'tgan, holatni yangilaymiz
      if (e instanceof ApiError && (e.code === 'section_closed' || e.code === 'on_break')) {
        show("Bo'lim vaqti tugadi — keyingi bosqich ochildi");
        void load(false);
        return false;
      }
      keys.forEach((k) => dirty.current.add(k)); // oflayn: keyingi safar qayta yuboriladi
      return false;
    }
  }, [goResult, load, show]);
  const save = useCallback(() => {
    const run = chain.current.then(saveNow, saveNow);
    chain.current = run.catch(() => false);
    return run;
  }, [saveNow]);

  useEffect(() => {
    const t = setInterval(() => void save(), SAVE_MS);
    const vis = () => document.visibilityState === 'hidden' && void save();
    document.addEventListener('visibilitychange', vis);
    return () => (clearInterval(t), document.removeEventListener('visibilitychange', vis));
  }, [save]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const submit = useCallback(async () => {
    if (!a || submitting) return;
    setSubmitting(true);
    await save();
    try {
      const r = await api<ResultView>(`/attempts/${a.id}/submit`, { body: {} });
      haptic('success');
      goResult(r.attemptId);
    } catch (e) {
      if (e instanceof ApiError && e.code === 'abandoned') {
        finished.current = true;
        closingConfirmation(false);
        return setGone(e.message);
      }
      autoFailed.current = true; // vaqt tugaganda avtomatik yakunlash xato bersa — qayta-qayta urinmasin
      setSubmitting(false);
      handle(e);
    }
  }, [a, submitting, save, goResult, handle]);

  /**
   * Ketma-ket test: joriy bosqichni yopish (yoki tanaffusni o'tkazib yuborish). `step` doim yuboriladi — takroriy
   * bosish yoki parallel avto-o'tish ikkinchi bosqichni yopmaydi. Saqlanmagan javoblar shu so'rov bilan ketadi.
   */
  const advance = useCallback(
    async (why: 'manual' | 'auto' | 'skip') => {
      const cur = aRef.current;
      if (!cur?.flow || advRef.current || finished.current) return;
      advRef.current = true;
      setAdvancing(true);
      await chain.current.catch(() => false);
      const keys = why === 'skip' ? [] : [...dirty.current];
      const payload = Object.fromEntries(keys.map((k) => [k, answersRef.current[k]]));
      if (keys.length) dirty.current = new Set();
      try {
        const r = await api<AttemptRes>(`/attempts/${cur.id}/section/next`, { body: { step: cur.flow.step, ...(keys.length ? { answers: payload } : {}) } });
        if (r.status === 'submitted') {
          haptic('success');
          return goResult((r as ResultView).attemptId);
        }
        haptic(why === 'skip' ? 'tap' : 'success');
        setSheet(null);
        applyView(r, true);
      } catch (e) {
        if (e instanceof ApiError && e.code === 'abandoned') {
          finished.current = true;
          closingConfirmation(false);
          setGone(e.message);
        } else if (e instanceof ApiError && e.status === 409) {
          await load(false);
        } else {
          keys.forEach((k) => dirty.current.add(k));
          if (why === 'auto') autoFailed.current = true;
          handle(e);
        }
      } finally {
        advRef.current = false;
        setAdvancing(false);
      }
    },
    [goResult, applyView, load, handle],
  );

  const deadline = a ? Date.parse(flow ? flow.sectionDeadline : a.deadlineAt) : NaN;
  const left = a ? Math.max(0, deadline - (now + offset)) : 1;
  const breakLeft = flow?.breakUntil ? Math.max(0, Date.parse(flow.breakUntil) - (now + offset)) : 0;

  // vaqt tugadi: oddiy test — yakunlash; ketma-ket — keyingi bosqich (Speaking o'zi yakunlaydi)
  useEffect(() => {
    if (!a || left > 0 || finished.current || autoFailed.current) return;
    if (!flow) {
      if (!submitting) {
        show('Vaqt tugadi — test yakunlanmoqda');
        void submit();
      }
      return;
    }
    if (flow.phase !== 'section' || advRef.current || guided) return;
    show(flow.step >= flow.stepCount - 1 ? 'Vaqt tugadi — test yakunlanmoqda' : "Vaqt tugadi — keyingi bo'limga o'tilmoqda");
    void advance('auto');
  }, [a, flow, left, submitting, submit, show, advance, guided]);

  // tanaffus tugadi: holatni serverdan olamiz (server bosqichni o'zi ochadi); soat farqi bo'lsa — 3 soniyada qayta
  const breakPoll = useRef(0);
  useEffect(() => {
    if (!onBreak || breakLeft > 0 || advRef.current) return;
    if (Date.now() - breakPoll.current < 3000) return;
    breakPoll.current = Date.now();
    void load(false);
  }, [onBreak, breakLeft, now, load]);

  // ── Joriy savol va belgilar qurilmada ──
  useEffect(() => {
    if (a) writeStore(a.flow && a.format !== 'standard' ? K.pos(a.id, a.flow.step) : K.pos(a.id), idx);
  }, [a, idx]);
  useEffect(() => {
    writeStore(K.split, split);
  }, [split]);

  const toggleFlag = useCallback(
    (qid: string) => {
      setFlags((f) => {
        const n = new Set(f);
        if (n.has(qid)) n.delete(qid);
        else n.add(qid);
        writeStore(K.flags(attemptId), n.size ? [...n] : null);
        return n;
      });
      haptic('select');
    },
    [attemptId],
  );

  const setAnswerFor = useCallback((q: QuestionPublic, v: unknown) => {
    setAnswers((x) => ({ ...x, [q.id]: v }));
    // Speaking javobini server o'zi saqlaydi (ovoz yuklanganda) — qayta yuborilmaydi
    if (q.type !== 'speaking') dirty.current.add(q.id);
  }, []);

  const go = useCallback(
    (n: number) => {
      if (!flat.length) return;
      const t = Math.max(0, Math.min(flat.length - 1, n));
      if (t === idx) return;
      void save();
      setI(t);
      setTab('question');
      haptic('tap');
      qPane.current?.scrollTo({ top: 0 });
    },
    [flat.length, idx, save],
  );
  const goId = (id: string) => {
    go(flat.findIndex((f) => f.q.id === id));
    setSheet(null);
  };

  const leave = async () => {
    await save();
    closingConfirmation(false);
    const hIdx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (hIdx > 0) nav(-1);
    else nav('/', { replace: true });
  };

  // Telegram «Orqaga»: rasm → oyna → chiqishni so'rash
  const backRef = useRef(() => undefined as void);
  backRef.current = () => {
    if (zoom) setZoom(null);
    else if (sheet) setSheet(null);
    else setSheet('exit');
  };
  useEffect(() => backButton(() => backRef.current()), []);

  // Klaviatura (kompyuter): ←/→ — savollar, A–D / 1–4 — javob, F — belgilash
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => undefined);
  keyRef.current = (e) => {
    if (!a || !flat.length || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || sheet || zoom || onBreak || intro || guided) return;
    const t = e.target as HTMLElement | null;
    if (t?.closest?.('input, textarea, [contenteditable="true"], [role="slider"], [role="separator"], .ps')) return;
    const cur = flat[idx];
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      go(idx + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      go(idx - 1);
    } else if (e.key === 'f' || e.key === 'F') {
      e.preventDefault();
      toggleFlag(cur.q.id);
    } else {
      const v = keyAnswer(cur.q, answers[cur.q.id], e.key);
      if (v !== undefined) {
        e.preventDefault();
        setAnswerFor(cur.q, v);
        haptic('select');
      }
    }
  };
  useEffect(() => {
    const f = (e: KeyboardEvent) => keyRef.current(e);
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, []);

  // Matn / savollar orasidagi ajratgich (kompyuter)
  const drag = (e: RPointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const r = main.current!.getBoundingClientRect();
    const mv = (ev: PointerEvent) => setSplit(Math.round(Math.min(70, Math.max(30, ((ev.clientX - r.left) / r.width) * 100))));
    const end = () => {
      el.removeEventListener('pointermove', mv);
      el.removeEventListener('pointerup', end);
      el.removeEventListener('pointercancel', end);
      el.classList.remove('drag');
    };
    el.classList.add('drag');
    el.addEventListener('pointermove', mv);
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  };

  const onImage = useCallback((src: string, alt: string) => (setZoom({ src, alt }), haptic('tap')), []);
  const onSpeakSaved = useCallback((q: QuestionPublic, v: unknown) => setAnswers((x) => ({ ...x, [q.id]: v })), []);
  const onSpeakFinish = useCallback(() => void advance('manual'), [advance]);
  const onConflict = useCallback(() => void load(false), [load]);

  const exitSheet =
    sheet === 'exit' ? (
      <Sheet onClose={() => setSheet(null)} label="Testdan chiqish">
        <div className="title">Testdan chiqasizmi?</div>
        <div className="mut sh-text">
          {onBreak
            ? `Tanaffus vaqti to'xtamaydi — ${clock(breakLeft)} qoldi. Keyin keyingi bo'lim taymeri boshlanadi.`
            : seq
              ? `Javoblaringiz saqlanadi. Bo'lim vaqti to'xtamaydi — ${clock(left)} ichida qaytib, shu joydan davom ettirishingiz mumkin.`
              : `Javoblaringiz saqlanadi. Vaqt to'xtamaydi — ${clock(left)} ichida qaytib, shu joydan davom ettirishingiz mumkin.`}
        </div>
        <button className="btn btn-primary btn-block" onClick={() => setSheet(null)}>Davom etish</button>
        <button className="btn btn-outline btn-block" onClick={leave}>Chiqish</button>
      </Sheet>
    ) : null;

  if (gone)
    return (
      <div className="screen no-tab" style={{ justifyContent: 'center', minHeight: '100vh' }}>
        <div className="card stack" style={{ padding: 24 }}>
          <h2 className="title">Vaqt tugadi</h2>
          <p style={{ opacity: 0.7 }}>{gone}</p>
          <button className="btn btn-primary" onClick={() => nav('/tests', { replace: true })}>Testlarga qaytish</button>
        </div>
      </div>
    );
  if (err) return <div className="screen no-tab"><ErrorBox error={err} retry={() => location.reload()} /></div>;
  if (!a) return <Spinner />;

  // ── Ketma-ket test: tanaffus va keyingi bo'lim ekranlari ──
  if (flow && onBreak)
    return (
      <div className={`pl${wide ? ' wide' : ''}`}>
        <BreakScreen flow={flow} exam={a.examCode} leftMs={breakLeft} busy={advancing} onSkip={() => void advance('skip')} onExit={() => setSheet('exit')} />
        {exitSheet}
        {toast}
      </div>
    );
  if (flow && intro && flat.length)
    return (
      <div className={`pl${wide ? ' wide' : ''}`}>
        <StepIntro flow={flow} exam={a.examCode} leftMs={left} onStart={() => (haptic('tap'), setIntro(false))} onExit={() => setSheet('exit')} />
        {exitSheet}
        {toast}
      </div>
    );
  if (!flat.length) return <Spinner />;

  const cur = flat[idx];
  const N = flat.length;
  const passage = cur.s.passage;
  const answeredN = flat.filter((f) => isAnswered(answers[f.q.id])).length;
  const unanswered = flat.filter((f) => !isAnswered(answers[f.q.id]));
  const flagged = flat.filter((f) => flags.has(f.q.id));
  const last = idx === N - 1;
  const flaggedCur = flags.has(cur.q.id);
  const numeric = a.examCode === 'sat' && /math/i.test(cur.s.title);
  const timerCls = left < 60_000 ? ' warn pulse' : left < 5 * 60_000 ? ' warn' : '';
  const splitMode = !!passage && wide;
  const tabMode = !!passage && !wide;
  const lastStep = !flow || flow.step >= flow.stepCount - 1;
  const step = flow ? flow.steps[flow.step] : null;
  const nextStep = flow ? flow.steps[flow.step + 1] : null;
  const endLabel = flow ? (lastStep ? 'Testni yakunlash' : "Bo'limni yakunlash") : 'Yakunlash';
  // CEFR Writing: bosqich boshidan o'tgan vaqt (yumshoq tavsiya uchun)
  const elapsedMin = flow && step ? Math.max(0, Math.floor((now + offset - (deadline - step.minutes * 60_000)) / 60_000)) : 0;
  const audioSecs = flow ? a.sections.filter((s) => s.audioUrl) : [];

  const header = (
    <header className="pl-top">
      <div className="pl-bar">
        <button className="pl-x" onClick={() => setSheet('exit')} aria-label="Testdan chiqish"><span aria-hidden /></button>
        <span className={`pl-timer tnum${timerCls}`} role="timer" aria-label={`${flow ? "Bo'lim" : 'Qolgan'} vaqti ${clock(left)}`}>{clock(left)}</span>
        {flow && <span className="pl-step">{stepLabel(a.examCode, flow)}</span>}
        {!guided && <span className="pl-count tnum"><b>{idx + 1}</b> / {N}</span>}
        {wide && <span className="pl-sec">{flow ? stepTitle(a.examCode, flow) : `${a.title} · ${cur.s.title}`}</span>}
        <span className="grow" />
        {wide && !guided && <button className="btn btn-well btn-sm" onClick={() => setSheet('grid')}>Savollar</button>}
        {wide && !guided && <button className="btn btn-ink btn-sm" onClick={() => setSheet('submit')}>{endLabel}</button>}
      </div>
      {flow ? (
        <StepRail flow={flow} exam={a.examCode} progress={guided ? 0 : (idx + 1) / N} />
      ) : (
        <div className="pl-prog" aria-hidden><i style={{ width: `${((idx + 1) / N) * 100}%` }} /></div>
      )}
      {!wide && flow && <div className="pl-stitle">{!guided && step && cur.s.title !== step.title ? (cur.s.title.startsWith(step.title) ? cur.s.title : `${stepTitle(a.examCode, flow)} · ${cur.s.title}`) : stepTitle(a.examCode, flow)}</div>}
      {tabMode && !guided && (
        <div className="pl-tabs seg-ctl" role="tablist">
          <button role="tab" aria-selected={tab === 'passage'} className={tab === 'passage' ? 'on' : ''} onClick={() => (setTab('passage'), haptic('select'))}>Matn</button>
          <button role="tab" aria-selected={tab === 'question'} className={tab === 'question' ? 'on' : ''} onClick={() => (setTab('question'), haptic('select'))}>{cur.q.n}-savol</button>
        </div>
      )}
    </header>
  );

  // ── Speaking: imtihonchi kabi ketma-ketlik ──
  if (guided && flow)
    return (
      <div className={`pl${wide ? ' wide' : ''}`}>
        {header}
        <SpeakingFlow
          key={`${a.id}.${flow.step}`}
          attemptId={a.id}
          storeKey={`${a.id}.${flow.step}`}
          exam={a.examCode}
          questions={flat.map((f) => f.q)}
          answers={answers}
          onSaved={onSpeakSaved}
          onFinish={onSpeakFinish}
          onConflict={onConflict}
          timeUp={left <= 0}
          finishing={advancing}
          onImage={onImage}
        />
        {exitSheet}
        {zoom && <ImageZoom src={zoom.src} alt={zoom.alt} onClose={() => setZoom(null)} />}
        {toast}
      </div>
    );

  return (
    <div
      className={`pl${wide ? ' wide' : ''}${typing ? ' typing' : ''}`}
      onFocus={(e) => !wide && (e.target as HTMLElement).matches('textarea, input') && setTyping(true)}
      onBlur={(e) => !wide && (e.target as HTMLElement).matches('textarea, input') && setTyping(false)}
    >
      {header}

      <div ref={main} className={`pl-main${splitMode ? ' split' : tabMode ? ' tabs' : ''}`} style={splitMode ? { gridTemplateColumns: `minmax(0, ${split}fr) 18px minmax(0, ${100 - split}fr)` } : undefined}>
        {passage && (
          <section key={cur.s.id} className={`pl-pane pl-pass${tabMode && tab !== 'passage' ? ' off' : ''}`} aria-label="Matn">
            <article className="pl-pin">
              <div className="pl-plabel">{cur.s.title}</div>
              <h2 className="pl-ptitle">{passage.title}</h2>
              <HighlightText text={passage.body} storageKey={K.hl(a.id, cur.s.id)} onImage={onImage} />
              <div className="pl-hint small mut">Belgilash uchun matnning bir qismini ajrating.</div>
            </article>
          </section>
        )}
        {splitMode && (
          <div
            className="pl-div"
            role="separator"
            aria-orientation="vertical"
            aria-label="Matn kengligi"
            aria-valuemin={30}
            aria-valuemax={70}
            aria-valuenow={split}
            tabIndex={0}
            onPointerDown={drag}
            onMouseDown={(e) => e.preventDefault()}
            onDoubleClick={() => setSplit(50)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                e.preventDefault();
                setSplit((s) => Math.min(70, Math.max(30, s + (e.key === 'ArrowLeft' ? -4 : 4))));
              }
            }}
          >
            <i />
          </div>
        )}
        <section ref={qPane} className={`pl-pane pl-qpane${tabMode && tab !== 'question' ? ' off' : ''}`} aria-label="Savol">
          <div className="pl-qin">
            {flow
              ? audioSecs.map((s) => (
                  <AudioOnce
                    key={s.id}
                    url={s.audioUrl!}
                    keyId={`${a.id}.${s.id}`}
                    plays={s.audioPlays}
                    hidden={s.id !== cur.s.id}
                    locked={playing !== null && playing !== s.id}
                    onPlaying={(on) => setPlaying((p) => (on ? s.id : p === s.id ? null : p))}
                  />
                ))
              : cur.s.audioUrl && <AudioOnce key={cur.s.id} url={cur.s.audioUrl} keyId={`${a.id}.${cur.s.id}`} plays={cur.s.audioPlays} />}
            <div className="pl-meta">
              <span className="pl-qn">
                <b>{cur.q.n}-savol</b>
                <span>{cur.s.title}{cur.q.points > 1 ? ` · ${cur.q.points} ball` : ''}</span>
              </span>
              <button className={`pl-flag${flaggedCur ? ' on' : ''}`} onClick={() => toggleFlag(cur.q.id)} aria-pressed={flaggedCur} title="Keyinga belgilash (F)">
                <span className="fl" aria-hidden />
                {flaggedCur ? 'Belgilangan' : 'Belgilash'}
              </button>
            </div>
            <QuestionView
              key={cur.q.id}
              q={cur.q}
              value={answers[cur.q.id]}
              onChange={(v) => setAnswerFor(cur.q, v)}
              attemptId={a.id}
              numeric={numeric}
              onImage={onImage}
              guide={cur.q.type === 'writing' ? { exam: a.examCode, elapsedMin } : undefined}
            />
            {wide && (
              <div className="pl-keys" aria-hidden>
                <span><kbd>←</kbd><kbd>→</kbd> savollar</span>
                {(cur.q.type === 'single' || cur.q.type === 'multi') && <span><kbd>A</kbd>–<kbd>D</kbd> yoki <kbd>1</kbd>–<kbd>4</kbd> javob</span>}
                {(cur.q.type === 'tfng' || cur.q.type === 'ynng') && <span><kbd>1</kbd>–<kbd>3</kbd> javob</span>}
                <span><kbd>F</kbd> belgilash</span>
              </div>
            )}
          </div>
        </section>
      </div>

      <footer className="pl-dock">
        <div className="pl-dockin">
          <button className="pl-gbtn" onClick={() => setSheet('grid')} aria-label="Savollar ro'yxati">
            <span className="g4" aria-hidden><i /><i /><i /><i /></span>
          </button>
          <button className="btn btn-well" disabled={idx === 0} onClick={() => go(idx - 1)}>Oldingi</button>
          {last ? (
            <button className="btn btn-ink" onClick={() => setSheet('submit')}>{flow ? (lastStep ? 'Yakunlash' : "Bo'limni yakunlash") : 'Yakunlash'}</button>
          ) : (
            <button className="btn btn-primary" onClick={() => go(idx + 1)}>Keyingi</button>
          )}
        </div>
      </footer>

      {sheet === 'grid' && (
        <Sheet onClose={() => setSheet(null)} label="Savollar" wide>
          <div className="between">
            <div className="title">{flow ? stepTitle(a.examCode, flow) : 'Savollar'}</div>
            <span className="pill tnum">{answeredN} / {N} javob</span>
          </div>
          {flow && <StepList flow={flow} exam={a.examCode} />}
          <div className="pl-legend">
            <span><i className="a" />javob berilgan</span>
            <span><i className="f" />belgilangan</span>
            <span><i />bo'sh</span>
            <span><i className="c" />hozirgi</span>
          </div>
          {a.sections.map((s) => {
            const list = flat.filter((f) => f.s.id === s.id);
            if (!list.length) return null;
            return (
              <div key={s.id} className="stack8">
                {a.sections.length > 1 && (
                  <div className="pl-gsec">
                    <b>{s.title}</b>
                    <span className="tnum">{list.filter((f) => isAnswered(answers[f.q.id])).length} / {list.length}</span>
                  </div>
                )}
                <div className="pl-grid">
                  {list.map((f) => {
                    const on = isAnswered(answers[f.q.id]);
                    const fl = flags.has(f.q.id);
                    const c = f.q.id === cur.q.id;
                    return (
                      <button
                        key={f.q.id}
                        className={`${on ? 'a' : ''}${fl ? ' f' : ''}${c ? ' c' : ''}`}
                        onClick={() => goId(f.q.id)}
                        aria-current={c ? 'true' : undefined}
                        aria-label={`${f.q.n}-savol${on ? ', javob berilgan' : ", bo'sh"}${fl ? ', belgilangan' : ''}`}
                      >
                        {f.q.n}
                        {fl && on && <span className="d" aria-hidden />}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
          <button className={`btn btn-block ${flaggedCur ? 'btn-outline' : 'btn-well'}`} onClick={() => toggleFlag(cur.q.id)}>
            {flaggedCur ? `${cur.q.n}-savoldan belgini olish` : `${cur.q.n}-savolni keyinga belgilash`}
          </button>
          <button className="btn btn-ink btn-block" onClick={() => setSheet('submit')}>{flow ? endLabel : 'Testni yakunlash'}</button>
          <div className="pl-report">
            <span className="small mut">{cur.q.n}-savolda xatolik ko'rdingizmi?</span>
            <ReportButton questionId={cur.q.id} />
          </div>
        </Sheet>
      )}

      {sheet === 'submit' && !flow && (
        <Sheet onClose={() => !submitting && setSheet(null)} label="Testni yakunlash">
          <div className="title">Testni yakunlaysizmi?</div>
          <div className="pl-sum">
            <div><b className="tnum">{answeredN}</b><span>javob berilgan</span></div>
            <div className={unanswered.length ? 'warn' : ''}><b className="tnum">{unanswered.length}</b><span>bo'sh</span></div>
            <div className={flagged.length ? 'flag' : ''}><b className="tnum">{flagged.length}</b><span>belgilangan</span></div>
          </div>
          {unanswered.length > 0 && <JumpList label="Bo'sh savollar — bosib o'ting" list={unanswered} onJump={goId} />}
          {flagged.length > 0 && <JumpList label="Belgilangan savollar" list={flagged} onJump={goId} />}
          <div className="mut sh-text">
            {unanswered.length ? `${unanswered.length} ta savolga javob berilmagan. ` : 'Barcha savollarga javob berdingiz. '}
            Vaqt: {clock(left)} qoldi. Yakunlangandan keyin javoblarni o'zgartirib bo'lmaydi.
          </div>
          <button className="btn btn-primary btn-block" disabled={submitting} onClick={submit}>{submitting ? 'Hisoblanmoqda…' : 'Yakunlash'}</button>
          <button className="btn btn-outline btn-block" disabled={submitting} onClick={() => setSheet(null)}>Davom etish</button>
        </Sheet>
      )}

      {sheet === 'submit' && flow && (
        <Sheet onClose={() => !advancing && setSheet(null)} label={endLabel}>
          <div className="title">{lastStep ? 'Testni yakunlaysizmi?' : "Bo'limni yakunlaysizmi?"}</div>
          <div className="small mut" style={{ fontWeight: 600 }}>{stepLabel(a.examCode, flow)} · {stepTitle(a.examCode, flow)}</div>
          <div className="pl-sum">
            <div><b className="tnum">{answeredN}</b><span>javob berilgan</span></div>
            <div className={unanswered.length ? 'warn' : ''}><b className="tnum">{unanswered.length}</b><span>bo'sh</span></div>
            <div className={flagged.length ? 'flag' : ''}><b className="tnum">{flagged.length}</b><span>belgilangan</span></div>
          </div>
          {unanswered.length > 0 && <JumpList label="Bo'sh savollar — bosib o'ting" list={unanswered} onJump={goId} />}
          {flagged.length > 0 && <JumpList label="Belgilangan savollar" list={flagged} onJump={goId} />}
          <div className="mut sh-text">
            {unanswered.length ? `${unanswered.length} ta savolga javob berilmagan. ` : "Bu bo'limdagi barcha savollarga javob berdingiz. "}
            Bo'lim vaqti: {clock(left)} qoldi. {lastStep ? "Yakunlangandan keyin javoblarni o'zgartirib bo'lmaydi." : "Yakunlangan bo'limga qaytib bo'lmaydi."}
            {!lastStep && step && step.breakAfter > 0 ? ` Keyin ${step.breakAfter} daqiqalik tanaffus.` : ''}
            {!lastStep && nextStep ? ` Keyingisi: ${stepTitle(a.examCode, flow, flow.step + 1)} — ${nextStep.minutes} daqiqa.` : ''}
          </div>
          <button className="btn btn-primary btn-block" disabled={advancing} onClick={() => void advance('manual')}>{advancing ? (lastStep ? 'Hisoblanmoqda…' : 'Yopilmoqda…') : endLabel}</button>
          <button className="btn btn-outline btn-block" disabled={advancing} onClick={() => setSheet(null)}>Davom etish</button>
        </Sheet>
      )}

      {exitSheet}

      {zoom && <ImageZoom src={zoom.src} alt={zoom.alt} onClose={() => setZoom(null)} />}
      {toast}
    </div>
  );
}
