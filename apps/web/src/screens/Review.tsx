/**
 * «Xatolarim» (minimal v2, 2026-12-07): testlarda xato qilingan savollar 1, 3, 7, 14, 30 kundan keyin qayta so'raladi.
 *  1) bosh ko'rinish: bitta qora karta «Bugun N ta savol» va bitta «Boshlash»; ostida — bugungi savollar qatorlari
 *     (fan · mavzu, savol boshi, qachon qaytadi) va har birida AI tushuntirish («Nega xato?»);
 *  2) takrorlash: ingichka progress chizig'i → savol → «Tekshirish» → natija + AI tushuntirish → «Keyingi»;
 *  3) yakun: to'g'ri javoblar soni, bitta tugma va takrorlangan savollar — har biri qachon qaytadi.
 * Imtihon filtri (bir nechta imtihon bo'lsa) — sarlavha o'ngidagi bitta kichik tugma.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent as RMouseEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import type { ExamCode, ResultQuestion, ReviewAnswerRes, ReviewItem, ReviewNextRes } from '@marra/shared';
import { api } from '../api';
import { useSession } from '../session';
import { backButton, haptic } from '../telegram';
import { EXAM_SHORT, ErrorBox, Rich, Spinner, useApiErrorHandler, usePaywall } from '../components/ui';
import { Sheet } from '../components/controls';
import { ReportButton, TutorButton, refreshReviewSummary, reviewMinutes, useReviewSummary, whenLabel } from '../components/learn';
import { useMedia } from '../hooks';
import { QuestionView, isAnswered, keyAnswer } from './player/Question';
import { ImageZoom } from './player/Media';
import { Matching as AnswerMatching, Options as AnswerOptions, show as showAnswer } from './Result';
import './player/player.css';
import './review.css';

const LIMIT = 20;
const EXAMS: ExamCode[] = ['sat', 'ielts', 'cefr', 'milliy'];
const isExam = (v: string | null): v is ExamCode => !!v && (EXAMS as string[]).includes(v);
type Done = { id: string; correct: boolean; nextDue: string | null; mastered: boolean; answer: unknown };

const Chev = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
    <path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

/** Savol matnidan qisqa oddiy matn (rasm, formula belgilari va markdown'siz) — ro'yxat qatori uchun. */
function snippet(md: string): string {
  const s = md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\$\$?([^$]*)\$\$?/g, (_, m: string) => m.replace(/\\[a-zA-Z]+/g, ' ').replace(/[{}\\]/g, ''))
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*#>`~|]/g, '')
    .replace(/_{2,}/g, '…')
    .replace(/\s+/g, ' ')
    .trim();
  return s.length > 140 ? `${s.slice(0, 140)}…` : s;
}

const topicOf = (it: ReviewItem) => `${it.subjectTitle}${it.topicTitle ? ` · ${it.topicTitle}` : ''}`;

/** Listening audiosi takrorlashda: istalgancha tinglash mumkin (o'z tugmamiz, brauzer pleyeri emas). */
export function ReplayAudio({ url }: { url: string }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [on, setOn] = useState(false);
  const [pos, setPos] = useState(0);
  const [dur, setDur] = useState(0);
  const toggle = () => {
    const a = ref.current;
    if (!a) return;
    haptic('tap');
    if (a.paused) a.play().then(() => setOn(true)).catch(() => setOn(false));
    else (a.pause(), setOn(false));
  };
  const fmt = (s: number) => (Number.isFinite(s) && s > 0 ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');
  return (
    <div className={`pl-audio${on ? ' play' : ''}`}>
      <audio ref={ref} src={url} preload="metadata" onEnded={() => (setOn(false), setPos(0))} onTimeUpdate={(e) => setPos(e.currentTarget.currentTime)} onLoadedMetadata={(e) => setDur(e.currentTarget.duration)} />
      <button type="button" className="pl-play" onClick={toggle} aria-label={on ? 'Pauza' : 'Audioni tinglash'}>
        {on ? <span className="rv-pause" aria-hidden><i /><i /></span> : <span className="tri" aria-hidden />}
      </button>
      <div className="grow stack8" style={{ gap: 6, minWidth: 0 }}>
        <div className="between">
          <b>Audio</b>
          <span className="small mut tnum">{fmt(pos)} / {fmt(dur)}</span>
        </div>
        <div className="pl-atrack"><i style={{ width: `${dur ? Math.min(100, (pos / dur) * 100) : 0}%` }} /></div>
      </div>
    </div>
  );
}

/** Tekshirilgan javob: variantlar / juftliklar / qisqa javob — siz tanlagan va (Pro) to'g'risi. */
function Checked({ item, value, res }: { item: ReviewItem; value: unknown; res: ReviewAnswerRes }) {
  const q = item.question;
  const rq: ResultQuestion = { id: q.id, sectionId: '', answered: isAnswered(value), n: q.n, type: q.type, prompt: q.prompt, options: q.options, correct: res.correct, given: value, ...(res.right !== null && res.right !== undefined && !res.proLocked ? { right: res.right } : {}) };
  const hasRight = 'right' in rq;
  return (
    <div className="stack pl-qv">
      <Rich className="pl-prompt" text={q.prompt} />
      {q.imageUrl && <img className="rv-img" src={q.imageUrl} alt="" />}
      {(q.type === 'single' || q.type === 'multi') && <AnswerOptions q={rq} />}
      {q.type === 'matching' && <AnswerMatching q={rq} />}
      {(q.type === 'tfng' || q.type === 'ynng' || q.type === 'short') && (
        <div className="rs-ans">
          <div className={res.correct ? 'ok' : 'no'}><span>Sizning javobingiz</span><b>{showAnswer(value, q)}</b></div>
          {hasRight && !res.correct && <div className="ok"><span>To'g'ri javob</span><b>{showAnswer(rq.right, q)}</b></div>}
        </div>
      )}
    </div>
  );
}

/**
 * Ro'yxat qatori: fan · mavzu va qachon qaytadi; savol boshi. AI tushuntirish — faqat savolga javob berilgandan
 * keyin (yakun ko'rinishi): ochilish ro'yxatida u to'g'ri javobni qayta yechishdan oldin oshkor qilardi.
 */
function MistakeRow({ item, when, answer }: { item: ReviewItem; when: string; answer?: unknown }) {
  return (
    <li className="rv2-row">
      <b className="rv2-topic">{topicOf(item)}</b>
      <small className="rv2-when">{when}</small>
      <span className="rv2-snip">{snippet(item.question.prompt)}</span>
      {answer !== undefined && <TutorButton link className="rv2-ai" questionId={item.question.id} cardId={item.cardId} answer={answer} label="Nega xato?" />}
    </li>
  );
}

/** Imtihon filtri: sarlavha o'ngidagi kichik tugma → oyna. */
function ExamFilter({ exam, exams, dueOf, onPick }: { exam: ExamCode | null; exams: ExamCode[]; dueOf: (e: ExamCode | null) => number; onPick: (e: ExamCode | null) => void }) {
  const [open, setOpen] = useState(false);
  const opts: (ExamCode | null)[] = [null, ...exams];
  return (
    <>
      <button type="button" className="rv2-filter" aria-haspopup="dialog" aria-expanded={open} aria-label={`Imtihon: ${exam ? EXAM_SHORT[exam] : 'hammasi'}`} onClick={() => (haptic('tap'), setOpen(true))}>
        {exam ? EXAM_SHORT[exam] : 'Hammasi'}
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
          <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <Sheet onClose={() => setOpen(false)} label="Imtihon">
          <div className="title">Imtihon</div>
          <div className="rv2-opts" role="radiogroup" aria-label="Imtihon">
            {opts.map((e) => (
              <button key={e ?? 'all'} type="button" role="radio" aria-checked={exam === e} className={`rv2-opt${exam === e ? ' on' : ''}`} onClick={() => (onPick(e), setOpen(false))}>
                <span>{e ? EXAM_SHORT[e] : 'Hammasi'}</span>
                <small className="tnum">{dueOf(e)} ta</small>
              </button>
            ))}
          </div>
        </Sheet>
      )}
    </>
  );
}

export function Review() {
  const backTo = ((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0 ? -1 : '/';
  const nav = useNavigate();
  const { me } = useSession();
  const paywall = usePaywall();
  const wide = useMedia('(min-width: 1024px)');
  const { handle, toast } = useApiErrorHandler();
  const summary = useReviewSummary();
  const [params, setParams] = useSearchParams();
  const exam = isExam(params.get('exam')) ? (params.get('exam') as ExamCode) : null;

  const [data, setData] = useState<ReviewNextRes | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const [started, setStarted] = useState(false);
  const [i, setI] = useState(0);
  const [value, setValue] = useState<unknown>(undefined);
  const [res, setRes] = useState<ReviewAnswerRes | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Done[]>([]);
  const [showPass, setShowPass] = useState(false);
  const [zoom, setZoom] = useState<{ src: string; alt: string } | null>(null);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let live = true;
    setData(null);
    setErr(null);
    setI(0);
    setValue(undefined);
    setRes(null);
    setDone([]);
    setShowPass(false);
    api<ReviewNextRes>(`/review/next?limit=${LIMIT}${exam ? `&exam=${exam}` : ''}`)
      .then((d) => live && setData({ items: Array.isArray(d?.items) ? d.items.filter((x) => x && x.cardId && x.question) : [], due: typeof d?.due === 'number' ? d.due : 0 }))
      .catch((e: Error) => live && setErr(e.message));
    return () => {
      live = false;
    };
  }, [exam, round]);

  const items = data?.items ?? [];
  const inSession = started && items.length > 0;
  const item = inSession ? items[i] ?? null : null;
  const finished = inSession && done.length >= items.length && !res;

  // «Orqaga»: takrorlash ichida — bosh ko'rinishga (ro'yxat yangilanadi), aks holda — sahifadan chiqish
  const leave = () => (typeof backTo === 'number' ? nav(backTo) : nav(backTo));
  const toList = () => {
    haptic('tap');
    setStarted(false);
    if (done.length) setRound((x) => x + 1);
    window.scrollTo(0, 0);
  };
  const onBack = inSession ? toList : leave;
  const backRef = useRef(onBack);
  backRef.current = onBack;
  useEffect(() => backButton(() => backRef.current()), []);

  // Urg'u rangi — joriy savol imtihoni
  const itemExam = item?.examCode;
  useEffect(() => {
    if (!itemExam) return;
    const root = document.documentElement;
    const prev = root.dataset.exam;
    root.dataset.exam = itemExam;
    return () => {
      if (prev) root.dataset.exam = prev;
    };
  }, [itemExam]);

  const check = useCallback(async () => {
    if (!item || res || busy || !isAnswered(value)) return;
    setBusy(true);
    try {
      const r = await api<ReviewAnswerRes>(`/review/${item.cardId}/answer`, { body: { answer: value } });
      setRes(r);
      setDone((d) => [...d, { id: item.cardId, correct: !!r.correct, nextDue: r.nextDue ?? null, mastered: !!r.mastered, answer: value }]);
      haptic(r.correct ? 'success' : 'error');
      refreshReviewSummary();
    } catch (e) {
      handle(e);
    } finally {
      setBusy(false);
    }
  }, [item, res, busy, value, handle]);

  const next = useCallback(() => {
    if (!res) return;
    haptic('tap');
    setRes(null);
    setValue(undefined);
    setShowPass(false);
    setI((x) => x + 1);
    top.current?.scrollIntoView({ block: 'start' });
    window.scrollTo(0, 0);
  }, [res]);

  const start = () => {
    haptic('tap');
    setStarted(true);
    window.scrollTo(0, 0);
  };

  // Klaviatura: A–D / 1–4 — javob, Enter — tekshirish / keyingi
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => undefined);
  keyRef.current = (e) => {
    if (!item || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || zoom) return;
    if (document.querySelector('.sh-panel')) return;
    const t = e.target as HTMLElement | null;
    const inField = !!t?.closest?.('input, textarea, [contenteditable="true"], .ps');
    if (e.key === 'Enter' && !(t?.tagName === 'BUTTON')) {
      if (res) next();
      else if (isAnswered(value)) void check();
      else return;
      e.preventDefault();
      return;
    }
    if (inField || res) return;
    const v = keyAnswer(item.question, value, e.key);
    if (v !== undefined) {
      e.preventDefault();
      setValue(v);
      haptic('select');
    }
  };
  useEffect(() => {
    const f = (e: KeyboardEvent) => keyRef.current(e);
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, []);

  const examsWithCards = useMemo(() => {
    const set = new Set<ExamCode>();
    for (const b of summary?.byExam ?? []) set.add(b.examCode);
    for (const g of me.goals) set.add(g.examCode);
    return EXAMS.filter((e) => set.has(e));
  }, [summary, me.goals]);
  const dueOf = (e: ExamCode | null) => (e ? summary?.byExam.find((b) => b.examCode === e)?.due ?? 0 : summary?.due ?? 0);
  const setExamFilter = (e: ExamCode | null) => {
    haptic('select');
    setStarted(false);
    const p = new URLSearchParams(params);
    if (e) p.set('exam', e);
    else p.delete('exam');
    setParams(p, { replace: true });
  };

  const zoomImg = (e: RMouseEvent) => {
    const t = e.target as HTMLElement;
    if (t.tagName === 'IMG' && (t.classList.contains('rich-img') || t.classList.contains('rv-img'))) {
      e.stopPropagation();
      setZoom({ src: (t as HTMLImageElement).src, alt: (t as HTMLImageElement).alt });
    }
  };

  const backBtn = (
    <button type="button" className="back" onClick={() => backRef.current()}>
      <svg width="8" height="14" viewBox="0 0 8 14" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M7 1L1 7l6 6" /></svg>
      Orqaga
    </button>
  );

  let body;
  if (err) {
    body = <ErrorBox error={err} retry={() => setRound((x) => x + 1)} />;
  } else if (!data) {
    body = <Spinner />;
  } else if (finished) {
    // ── 3) Yakun ──
    const ok = done.filter((d) => d.correct).length;
    const more = Math.max(0, data.due - done.length);
    const byId = new Map(items.map((x) => [x.cardId, x]));
    body = (
      <>
        <section className="rv2-hero" aria-label="Takrorlash tugadi">
          <small>Takrorlash tugadi</small>
          <b className="tnum">
            {ok} / {done.length} to'g'ri
          </b>
          {more > 0 ? (
            <button type="button" className="rv2-go" onClick={() => (haptic('tap'), setRound((x) => x + 1))}>
              Yana {Math.min(more, LIMIT)} ta savol
            </button>
          ) : (
            <Link to="/tests" className="rv2-go" onClick={() => haptic('tap')}>
              Test yechish
            </Link>
          )}
        </section>
        <ul className="rv2-list" aria-label="Takrorlangan savollar">
          {done.map((d) => {
            const it = byId.get(d.id);
            if (!it) return null;
            return <MistakeRow key={d.id} item={it} answer={d.answer} when={d.mastered ? "o'zlashtirildi" : whenLabel(d.nextDue) ?? 'keyinroq'} />;
          })}
        </ul>
      </>
    );
  } else if (item) {
    // ── 2) Takrorlash ──
    const q = item.question;
    const numeric = item.examCode === 'sat' && q.type === 'short';
    const pct = Math.round((done.length / items.length) * 100);
    body = (
      <div className="rv-session rv2-session" onClickCapture={zoomImg}>
        <div className="rv2-prog">
          <div className="rv2-prog-t">
            <b className="tnum">
              {i + 1} / {items.length}
            </b>
            <span>{topicOf(item)}</span>
          </div>
          <div className="rv2-bar" role="progressbar" aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={done.length} aria-label={`${done.length} / ${items.length} savol`}>
            <i style={{ width: `${pct}%` }} />
          </div>
        </div>
        {item.passage && (
          <div className={`rv-pass${showPass ? ' open' : ''}`}>
            <button type="button" className="rv-pass-h" aria-expanded={showPass} onClick={() => (haptic('select'), setShowPass((x) => !x))}>
              <span>
                <small>Matn</small>
                <b>{item.passage.title}</b>
              </span>
              <span className="rs-chev" aria-hidden />
            </button>
            {showPass && <Rich className="rv-pass-b pl-ptext" text={item.passage.body} />}
          </div>
        )}
        {item.audioUrl && <ReplayAudio key={item.cardId} url={item.audioUrl} />}
        <div className="rv-card" key={item.cardId}>
          {res ? (
            <Checked item={item} value={value} res={res} />
          ) : (
            <QuestionView q={q} value={value} onChange={setValue} attemptId="" numeric={numeric} onImage={(src, alt) => setZoom({ src, alt })} />
          )}
        </div>
        {res && (
          <div className="rv2-after" aria-live="polite">
            <div className={`rv2-fb ${res.correct ? 'ok' : 'no'}`}>
              <i aria-hidden />
              <b>{res.correct ? "To'g'ri" : "Noto'g'ri"}</b>
              <span>{res.mastered ? "o'zlashtirildi" : `qaytadi: ${whenLabel(res.nextDue) ?? (res.correct ? 'keyinroq' : 'ertaga')}`}</span>
            </div>
            {!res.proLocked && res.explanation && (
              <div className="rv2-expl">
                <small>Izoh</small>
                <Rich text={res.explanation} />
              </div>
            )}
            {res.proLocked && !res.correct && (
              <button type="button" className="rv2-line" onClick={() => paywall('explanations')}>
                <span>To'g'ri javob va izoh</span>
                <small>Pro</small>
                <Chev />
              </button>
            )}
            <TutorButton link className="rv2-line rv2-tutor" questionId={q.id} cardId={item.cardId} answer={value} label={res.correct ? 'AI tushuntirishi' : 'Nega xato?'} />
          </div>
        )}
        <div className="rv2-report">
          <ReportButton questionId={q.id} />
        </div>
        <div className="rv-dock">
          {res ? (
            <button type="button" className="rv2-go" onClick={next} autoFocus={wide}>
              {i + 1 >= items.length ? 'Yakunlash' : 'Keyingi'}
            </button>
          ) : (
            <button type="button" className="rv2-go" disabled={!isAnswered(value) || busy} onClick={() => void check()}>
              {busy ? 'Tekshirilmoqda…' : 'Tekshirish'}
            </button>
          )}
        </div>
      </div>
    );
  } else {
    // ── 1) Bosh ko'rinish ──
    const empty = items.length === 0;
    body = (
      <>
        <section className="rv2-hero" aria-label="Bugungi takrorlash">
          {empty ? (
            <>
              <b>Bugun takrorlash yo'q</b>
              <span>{summary && summary.total > 0 ? `Daftarda ${summary.total} ta savol — vaqti kelganda shu yerda chiqadi` : 'Testdagi xatolaringiz shu yerga tushadi'}</span>
              <Link to="/tests" className="rv2-go" onClick={() => haptic('tap')}>
                Test yechish
              </Link>
            </>
          ) : (
            <>
              <small className="tnum">~{reviewMinutes(Math.min(data.due || items.length, LIMIT))} daq</small>
              <b className="tnum">Bugun {data.due || items.length} ta savol</b>
              <button type="button" className="rv2-go" onClick={start}>
                Boshlash
              </button>
            </>
          )}
        </section>
        {!empty && (
          <ul className="rv2-list" aria-label="Bugungi savollar">
            {items.map((it) => (
              <MistakeRow key={it.cardId} item={it} when="bugun" />
            ))}
          </ul>
        )}
      </>
    );
  }

  return (
    <div ref={top} className={`screen no-tab rv rv2 st${inSession ? '' : ' rv2-home'}`}>
      {inSession ? (
        backBtn
      ) : (
        <>
          {backBtn}
          <div className="rv2-head">
            <h1 className="page-t">Xatolarim</h1>
            {examsWithCards.length > 1 && <ExamFilter exam={exam} exams={examsWithCards} dueOf={dueOf} onPick={setExamFilter} />}
          </div>
        </>
      )}
      {body}
      {zoom && <ImageZoom src={zoom.src} alt={zoom.alt} onClose={() => setZoom(null)} />}
      {toast}
    </div>
  );
}
