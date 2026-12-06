/**
 * Xatolar daftari: testlarda xato qilingan savollar 1, 3, 7, 14, 30 kundan keyin qayta so'raladi.
 * Savol → javob → darhol natija (to'g'ri — laym, xato — marjon) → Pro'da to'g'ri javob va izoh → «Keyingi».
 */
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent as RMouseEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import type { ExamCode, ResultQuestion, ReviewAnswerRes, ReviewItem, ReviewNextRes } from '@marra/shared';
import { api } from '../api';
import { useSession } from '../session';
import { haptic } from '../telegram';
import { EXAM_SHORT, ErrorBox, Rich, Spinner, useApiErrorHandler, useBack, usePaywall } from '../components/ui';
import { IcRepeat } from '../components/icons';
import { ReportButton, TutorButton, refreshReviewSummary, reviewMinutes, useReviewSummary, whenLabel } from '../components/learn';
import { useMedia } from '../hooks';
import { QuestionView, isAnswered, keyAnswer } from './player/Question';
import { ImageZoom } from './player/Media';
import { Matching as AnswerMatching, Options as AnswerOptions, show as showAnswer } from './Result';
import './player/player.css';

const LIMIT = 20;
const EXAMS: ExamCode[] = ['sat', 'ielts', 'milliy', 'cefr'];
const isExam = (v: string | null): v is ExamCode => v === 'sat' || v === 'ielts' || v === 'milliy';
type Done = { id: string; correct: boolean; nextDue: string | null; mastered: boolean };

/** Listening audiosi takrorlashda: istalgancha tinglash mumkin (o'z tugmamiz, brauzer pleyeri emas). */
function ReplayAudio({ url }: { url: string }) {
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

function Dots({ n, cur, done }: { n: number; cur: number; done: Done[] }) {
  return (
    <div className="rv-dots" role="progressbar" aria-valuemin={0} aria-valuemax={n} aria-valuenow={done.length} aria-label={`${done.length} / ${n} savol`}>
      {Array.from({ length: n }, (_, i) => {
        const d = done[i];
        return <i key={i} className={d ? (d.correct ? 'ok' : 'no') : i === cur ? 'cur' : ''} />;
      })}
    </div>
  );
}

export function Review() {
  const backTo = ((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0 ? -1 : '/';
  useBack(backTo);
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
    api<ReviewNextRes>(`/review/next?limit=${LIMIT}${exam ? `&exam=${exam}` : ''}`)
      .then((d) => live && setData({ items: Array.isArray(d?.items) ? d.items.filter((x) => x && x.cardId && x.question) : [], due: typeof d?.due === 'number' ? d.due : 0 }))
      .catch((e: Error) => live && setErr(e.message));
    return () => {
      live = false;
    };
  }, [exam, round]);

  const items = data?.items ?? [];
  const item = items[i] ?? null;
  const finished = !!data && items.length > 0 && done.length >= items.length && !res;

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
      setDone((d) => [...d, { id: item.cardId, correct: !!r.correct, nextDue: r.nextDue ?? null, mastered: !!r.mastered }]);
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

  const head = (
    <div className="rv-head">
      <div className="rv-title">
        <span className="ic" aria-hidden><IcRepeat /></span>
        <div>
          <h1 className="page-t">Xatolar daftari</h1>
          {summary && (
            <span className="small mut">
              {summary.total} ta savol · {summary.mastered} tasi o'zlashtirilgan
            </span>
          )}
        </div>
      </div>
      {examsWithCards.length > 1 && (
        <div className="chips" role="group" aria-label="Imtihon">
          <button type="button" aria-pressed={exam === null} className={`chip${exam === null ? ' on' : ''}`} onClick={() => setExamFilter(null)}>
            Hammasi{summary ? <span className="chip-n">{summary.due}</span> : null}
          </button>
          {examsWithCards.map((e) => (
            <button key={e} type="button" aria-pressed={exam === e} className={`chip ${e}${exam === e ? ' on' : ''}`} onClick={() => setExamFilter(e)}>
              {EXAM_SHORT[e]}{summary ? <span className="chip-n">{dueOf(e)}</span> : null}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  let body;
  if (err) body = <ErrorBox error={err} retry={() => setRound((x) => x + 1)} />;
  else if (!data) body = <Spinner />;
  else if (items.length === 0)
    body = (
      <div className="rv-empty">
        <span className="rv-empty-mark" aria-hidden><IcRepeat size={26} /></span>
        <h2 className="title">Bugun takrorlash yo'q</h2>
        <p>
          {summary && summary.total > 0
            ? `Daftarda ${summary.total} ta savol, ${summary.mastered} tasi o'zlashtirilgan. Keyingilari o'z vaqtida shu yerda paydo bo'ladi.`
            : "Testlarda xato qilgan savollaringiz shu yerga tushadi va 1, 3, 7, 14, 30 kundan keyin qayta so'raladi — xato takrorlanmaguncha."}
        </p>
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <Link to="/tests" className="btn btn-ink btn-sm">Test yechish</Link>
          <Link to="/" className="btn btn-white btn-sm">Bosh sahifa</Link>
        </div>
      </div>
    );
  else if (finished) {
    const ok = done.filter((d) => d.correct).length;
    const mastered = done.filter((d) => d.mastered).length;
    const dues = done.filter((d) => !d.mastered && d.nextDue).map((d) => d.nextDue as string).sort();
    const nextWhen = whenLabel(dues[0] ?? null);
    const more = Math.max(0, data.due - done.length);
    body = (
      <div className="rv-done st">
        <div className="rv-done-hero">
          <span className="k">Takrorlash tugadi</span>
          <b className="tnum">{ok}<small>/{done.length}</small></b>
          <span>to'g'ri javob</span>
          <Dots n={items.length} cur={-1} done={done} />
        </div>
        <div className="rv-done-kv">
          <div><b className="tnum">{done.length}</b><span>savol takrorlandi</span></div>
          <div><b className="tnum">{mastered}</b><span>o'zlashtirildi</span></div>
          <div><b>{nextWhen ?? '—'}</b><span>keyingi takrorlash</span></div>
        </div>
        <p className="mut small" style={{ margin: 0 }}>
          {done.length - ok > 0 ? "Xato qilingan savollar ertaga yana so'raladi. To'g'ri javob berilganlari keyinroq — 3, 7, 14 va 30 kundan keyin." : "Barchasi to'g'ri — savollar keyingi qutiga o'tdi va keyinroq qayta so'raladi."}
        </p>
        <div className="rv-actions">
          {more > 0 ? (
            <button type="button" className="btn btn-primary" onClick={() => (haptic('tap'), setRound((x) => x + 1))}>Yana {Math.min(more, LIMIT)} ta savol</button>
          ) : (
            <Link to="/tests" className="btn btn-primary">Yangi test yechish</Link>
          )}
          <Link to="/" className="btn btn-outline">Bosh sahifaga</Link>
        </div>
      </div>
    );
  } else if (item) {
    const q = item.question;
    const numeric = item.examCode === 'sat' && q.type === 'short';
    body = (
      <div className="rv-session" onClickCapture={zoomImg}>
        <Dots n={items.length} cur={i} done={done} />
        <div className="rv-meta">
          <span className="rv-n tnum"><b>{i + 1}</b> / {items.length}</span>
          <span className="rv-sub">{item.subjectTitle}{item.topicTitle ? ` · ${item.topicTitle}` : ''}</span>
          <span className="pill" title="Quti: har to'g'ri javobda keyingisiga o'tadi">{item.lapses > 0 ? `${item.lapses} marta xato` : `${Math.min(5, item.box)}/5 quti`}</span>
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
          <div className="rv-after" aria-live="polite">
            <div className={`rv-fb ${res.correct ? 'ok' : 'no'}`}>
              <span className="rv-fb-mark" aria-hidden>{res.correct ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5 9-10" /></svg> : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>}</span>
              <div>
                <b>{res.correct ? "To'g'ri" : "Noto'g'ri"}</b>
                <span>
                  {res.mastered
                    ? "O'zlashtirildi — savol daftardan chiqdi"
                    : res.correct
                      ? `Keyingi takrorlash: ${whenLabel(res.nextDue) ?? 'keyinroq'}`
                      : `Yana so'raymiz: ${whenLabel(res.nextDue) ?? 'ertaga'}`}
                </span>
              </div>
            </div>
            {!res.proLocked && res.explanation && (
              <div className="rs-expl">
                <div className="small" style={{ fontWeight: 700 }}>Izoh</div>
                <Rich text={res.explanation} />
              </div>
            )}
            {res.proLocked && !res.correct && (
              <div className="rv-teaser">
                <div>
                  <b>To'g'ri javob va izoh — Pro'da</b>
                  <span>Xatoingiz nimada ekanini tushunib, keyingi safar to'g'ri yeching.</span>
                </div>
                <button type="button" className="btn btn-lime btn-sm" onClick={() => paywall('explanations')}>Pro bilan ochish</button>
              </div>
            )}
            <div className="rv-tools">
              {!res.correct && <TutorButton questionId={q.id} cardId={item.cardId} answer={value} />}
              <ReportButton questionId={q.id} />
            </div>
          </div>
        )}
        {!res && (
          <div className="rv-tools quiet">
            <ReportButton questionId={q.id} />
          </div>
        )}
        <div className="rv-dock">
          {res ? (
            <button type="button" className="btn btn-ink btn-block" onClick={next} autoFocus={wide}>
              {i + 1 >= items.length ? 'Yakunlash' : 'Keyingi'}
            </button>
          ) : (
            <button type="button" className="btn btn-accent btn-block" disabled={!isAnswered(value) || busy} onClick={() => void check()}>
              {busy ? 'Tekshirilmoqda…' : 'Tekshirish'}
            </button>
          )}
          {wide && <span className="rv-keys" aria-hidden><kbd>A</kbd>–<kbd>D</kbd> javob · <kbd>Enter</kbd> {res ? 'keyingi' : 'tekshirish'}</span>}
        </div>
      </div>
    );
  }

  return (
    <div ref={top} className="screen no-tab rv st">
      <button type="button" className="back" onClick={() => (typeof backTo === 'number' ? nav(backTo) : nav(backTo))}>
        <svg width="8" height="14" viewBox="0 0 8 14" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M7 1L1 7l6 6" /></svg>
        Orqaga
      </button>
      {head}
      {data && items.length > 0 && !finished && summary && i === 0 && done.length === 0 && (
        <div className="small mut rv-intro">Bugun {items.length} ta savol · ~{reviewMinutes(items.length)} daqiqa. Javob bering — darhol tekshiramiz.</div>
      )}
      {body}
      {zoom && <ImageZoom src={zoom.src} alt={zoom.alt} onClose={() => setZoom(null)} />}
      {toast}
    </div>
  );
}
