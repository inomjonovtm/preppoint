/**
 * Smart mashq — moslashuvchan qisqa sessiya (5–12 savol). Har javob darhol tekshiriladi: to'g'ri/xato, izoh,
 * «Nur tushuntirsin»; keyingi savolni server shu javobga qarab tanlaydi (mavzu, qiyinlik, daftardagi eski xato).
 *  1) savol: bo'lakli progress, mavzu, daraja nuqtalari (Oson / O'rta / Qiyin), ketma-ket to'g'ri javoblar, XP;
 *  2) javobdan keyin: yashil/qizil varaq — izoh va «Davom etish»;
 *  3) yakun: natija, XP (sanaladi), daraja va mavzular bo'yicha o'zlashtirish «oldin → keyin».
 */
import { useCallback, useEffect, useRef, useState, type MouseEvent as RMouseEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { levelBand, type DrillAnswerRes, type DrillQuestion, type DrillResult, type DrillView, type ResultQuestion } from '@marra/shared';
import { api } from '../api';
import { backButton, haptic } from '../telegram';
import { ErrorBox, Rich, Spinner, useApiErrorHandler } from '../components/ui';
import { Sheet } from '../components/controls';
import { ReportButton, TutorButton, refreshReviewSummary } from '../components/learn';
import { useMedia } from '../hooks';
import { QuestionView, isAnswered, keyAnswer } from './player/Question';
import { ImageZoom } from './player/Media';
import { Matching as AnswerMatching, Options as AnswerOptions, show as showAnswer } from './Result';
import { ReplayAudio } from './Review';
import './player/player.css';
import './review.css';
import './drill.css';

const LEVEL_NAME = ['', 'Oson', "O'rta", 'Qiyin'];
const KIND_NOTE: Record<DrillQuestion['kind'], string | null> = { new: null, review: 'Eski xatoingiz', retry: 'Qayta urinish' };

/** Qiyinlik: uchta nuqta va nomi. `move` — hozirgina o'zgardi (bir marta «sakraydi»). */
export function LevelDots({ level, move = 0 }: { level: number; move?: -1 | 0 | 1 }) {
  const band = levelBand(level);
  return (
    <span className={`dr-level${move > 0 ? ' up' : move < 0 ? ' down' : ''}`} aria-label={`Qiyinlik: ${LEVEL_NAME[band]}`}>
      <span className="dr-dots" aria-hidden>
        {[1, 2, 3].map((n) => (
          <i key={n} className={n <= band ? 'on' : ''} />
        ))}
      </span>
      {LEVEL_NAME[band]}
    </span>
  );
}

/** 0 dan `to` gacha sanaydi (yakun ekranidagi XP). Harakatni kamaytirish yoqilgan bo'lsa — darhol. */
function CountUp({ to, ms = 900 }: { to: number; ms?: number }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || to <= 0) return setV(to);
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / ms);
      setV(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, ms]);
  return <>{v}</>;
}

/** Kunlik XP halqasi. */
export function XpRing({ value, goal, size = 64 }: { value: number; goal: number; size?: number }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const k = goal > 0 ? Math.min(1, value / goal) : 0;
  return (
    <svg className={`dr-ring${k >= 1 ? ' full' : ''}`} width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={`Bugun ${value} / ${goal} XP`}>
      <circle cx="32" cy="32" r={r} fill="none" stroke="var(--neu)" strokeWidth="8" />
      <circle cx="32" cy="32" r={r} fill="none" stroke="var(--pencil)" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${c * k} ${c}`} transform="rotate(-90 32 32)" />
      <path d="M35 18 24 35h7l-2 11 11-17h-7z" fill={k >= 1 ? 'var(--ink)' : 'var(--well)'} />
    </svg>
  );
}

/** Tekshirilgan savol: variantlar / juftliklar / qisqa javob — siz tanlagan va to'g'risi. */
function Checked({ dq, value, res }: { dq: DrillQuestion; value: unknown; res: DrillAnswerRes }) {
  const q = dq.question;
  const rq: ResultQuestion = { id: q.id, sectionId: '', answered: isAnswered(value), n: q.n, type: q.type, prompt: q.prompt, options: q.options, correct: res.correct, given: value, ...(res.right !== null && res.right !== undefined ? { right: res.right } : {}) };
  return (
    <div className="stack pl-qv">
      <Rich className="pl-prompt" text={q.prompt} />
      {q.imageUrl && <img className="rv-img" src={q.imageUrl} alt="" />}
      {(q.type === 'single' || q.type === 'multi') && <AnswerOptions q={rq} />}
      {q.type === 'matching' && <AnswerMatching q={rq} />}
      {(q.type === 'tfng' || q.type === 'ynng' || q.type === 'short') && (
        <div className="rs-ans">
          <div className={res.correct ? 'ok' : 'no'}><span>Sizning javobingiz</span><b>{showAnswer(value, q)}</b></div>
          {'right' in rq && !res.correct && <div className="ok"><span>To'g'ri javob</span><b>{showAnswer(rq.right, q)}</b></div>}
        </div>
      )}
    </div>
  );
}

const PRAISE = ["To'g'ri!", 'Barakalla!', 'Aniq!', "Zo'r!"];

function Finish({ drill, result, onAgain, onHome, busy }: { drill: DrillView; result: DrillResult; onAgain: () => void; onHome: () => void; busy: boolean }) {
  const pct = result.total ? Math.round((result.correct / result.total) * 100) : 0;
  const from = levelBand(result.levelFrom);
  const to = levelBand(result.levelTo);
  const headline = pct >= 85 ? 'Ajoyib natija' : pct >= 60 ? 'Yaxshi ish' : 'Mashq tugadi';
  const dayDone = result.xpToday >= result.xpGoal;
  return (
    <div className="dr-fin st">
      <section className="dr-fin-hero" aria-label="Mashq natijasi">
        <small>{drill.title}</small>
        <h1>{headline}</h1>
        <p className="dr-fin-score tnum">
          <span className="mk-swipe">{result.correct} / {result.total} to'g'ri</span>
        </p>
        <div className="dr-fin-xp">
          <XpRing value={result.xpToday} goal={result.xpGoal} size={72} />
          <div>
            <b className="tnum">+<CountUp to={result.xp} /> XP</b>
            <span className="tnum">{dayDone ? 'Kunlik maqsad bajarildi' : `Bugun ${result.xpToday} / ${result.xpGoal} XP`}</span>
          </div>
        </div>
      </section>

      <div className="dr-fin-facts">
        <div>
          <small>Qiyinlik</small>
          <b>{from === to ? LEVEL_NAME[to] : `${LEVEL_NAME[from]} → ${LEVEL_NAME[to]}`}</b>
          <LevelDots level={result.levelTo} move={to > from ? 1 : to < from ? -1 : 0} />
        </div>
        <div>
          <small>Vaqt</small>
          <b className="tnum">{result.minutes} daq</b>
          <span>{result.planDone ? 'Rejadagi vazifa bajarildi' : `${result.total} ta savol`}</span>
        </div>
      </div>

      {result.topics.length > 0 && (
        <section className="dr-fin-topics" aria-label="Mavzular bo'yicha o'zlashtirish">
          <h2>Mavzular</h2>
          {result.topics.map((t) => {
            const after = t.after ?? 0;
            const before = t.before ?? after;
            const diff = t.before !== null && t.after !== null ? t.after - t.before : null;
            return (
              <div key={t.topicId} className="dr-topic">
                <div className="dr-topic-h">
                  <b>{t.title}</b>
                  <span className="tnum">
                    {t.correct} / {t.total}
                  </span>
                </div>
                <div className="dr-topic-bar" role="img" aria-label={`O'zlashtirish ${t.after ?? '—'}%${diff !== null ? `, oldin ${t.before}%` : ''}`}>
                  <i className="was" style={{ width: `${Math.min(before, after)}%` }} />
                  {after > before && <i className="gain" style={{ left: `${before}%`, width: `${after - before}%` }} />}
                  {after < before && <i className="loss" style={{ left: `${after}%`, width: `${before - after}%` }} />}
                </div>
                <small className="tnum">
                  {t.after !== null ? `${t.after}%` : 'hali baho yo\'q'}
                  {diff !== null && diff !== 0 && <em className={diff > 0 ? 'up' : 'down'}>{diff > 0 ? `+${diff}` : diff}</em>}
                </small>
              </div>
            );
          })}
        </section>
      )}

      {result.mistakes > 0 && (
        <p className="dr-fin-note">
          {result.mistakes} ta xato «Xatolarim» daftariga tushdi. Ertaga, keyin 3, 7, 14 va 30 kundan so'ng qayta so'raladi.
        </p>
      )}

      <div className="dr-fin-actions">
        <button type="button" className="btn btn-primary" onClick={onAgain} disabled={busy}>
          Yana bir mashq
        </button>
        <button type="button" className="btn btn-outline" onClick={onHome}>
          Bosh sahifaga
        </button>
      </div>
    </div>
  );
}

export function Drill() {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const wide = useMedia('(min-width: 1024px)');
  const { handle, toast } = useApiErrorHandler();

  const [drill, setDrill] = useState<DrillView | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [cur, setCur] = useState<DrillQuestion | null>(null);
  const [value, setValue] = useState<unknown>(undefined);
  const [res, setRes] = useState<DrillAnswerRes | null>(null);
  const [result, setResult] = useState<DrillResult | null>(null);
  const [marks, setMarks] = useState<boolean[]>([]);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [zoom, setZoom] = useState<{ src: string; alt: string } | null>(null);
  const [round, setRound] = useState(0);
  const shownAt = useRef(Date.now());
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let live = true;
    setDrill(null);
    setErr(null);
    setRes(null);
    setResult(null);
    setValue(undefined);
    setMarks([]);
    api<DrillView>(`/drills/${id}`)
      .then((d) => {
        if (!live) return;
        setDrill(d);
        setCur(d.current);
        setResult(d.result);
        shownAt.current = Date.now();
      })
      .catch((e: Error) => live && setErr(e.message));
    return () => {
      live = false;
    };
  }, [id, round]);

  // Urg'u rangi — mashq imtihoni
  const exam = drill?.examCode;
  useEffect(() => {
    if (!exam) return;
    const root = document.documentElement;
    const prev = root.dataset.exam;
    root.dataset.exam = exam;
    return () => {
      if (prev) root.dataset.exam = prev;
    };
  }, [exam]);

  const goHome = useCallback(() => nav('/', { replace: true }), [nav]);

  // «Orqaga»: javob berilgan bo'lsa — tasdiq so'raladi (natija saqlanadi), aks holda darhol chiqiladi
  const answered = drill ? drill.answered : 0;
  const onBack = () => {
    if (result || !drill || answered === 0) return goHome();
    haptic('tap');
    setConfirm(true);
  };
  const backRef = useRef(onBack);
  backRef.current = onBack;
  useEffect(() => backButton(() => backRef.current()), []);

  const check = useCallback(async () => {
    if (!drill || !cur || res || busy || !isAnswered(value)) return;
    setBusy(true);
    try {
      const r = await api<DrillAnswerRes>(`/drills/${drill.id}/answer`, { body: { questionId: cur.question.id, answer: value, ms: Math.min(Date.now() - shownAt.current, 3_600_000) } });
      setRes(r);
      setMarks((m) => [...m, r.correct]);
      setDrill((d) => (d ? { ...d, answered: r.answered, size: r.size, level: r.level, run: r.run, xp: d.xp + r.xp, correct: d.correct + (r.correct ? 1 : 0) } : d));
      haptic(r.correct ? 'success' : 'error');
      if (!r.correct) refreshReviewSummary();
    } catch (e) {
      // sessiya boshqa oynada davom etgan bo'lsa (409) — holatni qayta yuklaymiz
      handle(e);
      setRound((x) => x + 1);
    } finally {
      setBusy(false);
    }
  }, [drill, cur, res, busy, value, handle]);

  const next = useCallback(() => {
    if (!res) return;
    haptic('tap');
    if (res.result) setResult(res.result);
    setCur(res.next);
    setRes(null);
    setValue(undefined);
    setShowPass(false);
    shownAt.current = Date.now();
    top.current?.scrollIntoView({ block: 'start' });
    window.scrollTo(0, 0);
  }, [res]);

  const finishEarly = async () => {
    if (!drill || busy) return;
    setBusy(true);
    try {
      const d = await api<DrillView>(`/drills/${drill.id}/finish`, { body: {} });
      setConfirm(false);
      if (d.result) {
        setDrill(d);
        setRes(null);
        setResult(d.result);
      } else goHome();
    } catch (e) {
      handle(e);
    } finally {
      setBusy(false);
    }
  };

  const again = async () => {
    if (!drill || busy) return;
    haptic('tap');
    setBusy(true);
    try {
      const d = await api<DrillView>('/drills', { body: { goalId: drill.goalId } });
      nav(`/drill/${d.id}`, { replace: true });
    } catch (e) {
      handle(e);
    } finally {
      setBusy(false);
    }
  };

  // Klaviatura: A–D / 1–4 — javob, Enter — tekshirish / davom etish
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => undefined);
  keyRef.current = (e) => {
    if (!cur || result || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || zoom) return;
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
    const v = keyAnswer(cur.question, value, e.key);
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

  const zoomImg = (e: RMouseEvent) => {
    const t = e.target as HTMLElement;
    if (t.tagName === 'IMG' && (t.classList.contains('rich-img') || t.classList.contains('rv-img'))) {
      e.stopPropagation();
      setZoom({ src: (t as HTMLImageElement).src, alt: (t as HTMLImageElement).alt });
    }
  };

  let body;
  if (err) body = <ErrorBox error={err} retry={() => setRound((x) => x + 1)} />;
  else if (!drill) body = <Spinner />;
  else if (result) body = <Finish drill={drill} result={result} onAgain={() => void again()} onHome={goHome} busy={busy} />;
  else if (!cur) body = <ErrorBox error="Savol topilmadi" retry={() => setRound((x) => x + 1)} />;
  else {
    const q = cur.question;
    const numeric = drill.examCode === 'sat' && q.type === 'short';
    // bo'laklar: javob berilganlar (shu oynada — yashil/qizil; avvalgilar — neytral), joriy, qolganlar
    const total = Math.max(drill.size, drill.answered + (res ? 0 : 1));
    const earlier = drill.answered - marks.length;
    // javoblar varag'i doirachalari: avvalgi — grafit, shu oynada — yashil/qizil, joriy — halqa, qolganlar — bo'sh
    const segs = Array.from({ length: total }, (_, i) => (i < earlier ? 'on' : i < drill.answered ? (marks[i - earlier] ? 'ok' : 'bad') : i === drill.answered && !res ? 'now' : ''));
    const note = KIND_NOTE[cur.kind];
    const praise = PRAISE[(drill.answered + drill.run) % PRAISE.length];
    body = (
      <div className="dr-session" onClickCapture={zoomImg}>
        <div className="dr-top">
          <button type="button" className="dr-x" onClick={() => backRef.current()} aria-label="Mashqdan chiqish">
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden><path d="M3 3l10 10M13 3L3 13" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
          </button>
          <div className="dr-segs bubs" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={drill.answered} aria-label={`${drill.answered} / ${total} savol`}>
            {segs.map((s, i) => (
              <i key={i} className={s} />
            ))}
          </div>
          <span className="dr-xp tnum" aria-label={`${drill.xp} XP`}>
            <svg width="14" height="18" viewBox="0 0 14 18" aria-hidden><path d="M8.5 0 0 10.5h5.4L3.8 18 13 7H7.4z" fill="currentColor" /></svg>
            {drill.xp}
          </span>
        </div>

        <div className="dr-meta">
          <span className="dr-topicname">{cur.topicTitle ?? drill.title}</span>
          <LevelDots level={res ? res.level : drill.level} move={res ? res.levelMove : 0} />
        </div>
        {(note || cur.ai || drill.run >= 2) && (
          <div className="dr-tags">
            {note && <span className={`dr-tag ${cur.kind}`}>{note}</span>}
            {cur.ai && <span className="dr-tag ai">Nur yozgan savol</span>}
            {drill.run >= 2 && <span className="dr-tag run tnum">{drill.run} ta ketma-ket to'g'ri</span>}
          </div>
        )}

        {cur.passage && (
          <div className={`rv-pass${showPass ? ' open' : ''}`}>
            <button type="button" className="rv-pass-h" aria-expanded={showPass} onClick={() => (haptic('select'), setShowPass((x) => !x))}>
              <span>
                <small>Matn</small>
                <b>{cur.passage.title}</b>
              </span>
              <span className="rs-chev" aria-hidden />
            </button>
            {showPass && <Rich className="rv-pass-b pl-ptext" text={cur.passage.body} />}
          </div>
        )}
        {cur.audioUrl && <ReplayAudio key={cur.audioUrl} url={cur.audioUrl} />}

        <div className="rv-card dr-card" key={`${q.id}:${drill.answered}`}>
          {res ? <Checked dq={cur} value={value} res={res} /> : <QuestionView q={q} value={value} onChange={setValue} attemptId="" numeric={numeric} onImage={(src, alt) => setZoom({ src, alt })} />}
        </div>

        {res ? (
          <div className={`dr-fb ${res.correct ? 'ok' : 'no'}`} aria-live="polite">
            <div className="dr-fb-h">
              <span className="dr-fb-ic" aria-hidden>
                {res.correct ? (
                  <svg width="18" height="18" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 16 16"><path d="M3 3l10 10M13 3L3 13" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" /></svg>
                )}
              </span>
              <b>{res.correct ? praise : "Noto'g'ri"}</b>
              {res.xp > 0 && <span className="dr-fb-xp tnum">+{res.xp} XP</span>}
            </div>
            {res.levelMove !== 0 && <p className="dr-fb-move">{res.levelMove > 0 ? 'Keyingi savol qiyinroq bo\'ladi.' : 'Keyingi savol osonroq bo\'ladi.'}</p>}
            {!res.correct && cur.kind !== 'retry' && <p className="dr-fb-move">Bu savol «Xatolarim» daftariga tushdi.</p>}
            {res.explanation && <Rich className="dr-fb-expl" text={res.explanation} />}
            <div className="dr-fb-links">
              <TutorButton link className="dr-fb-link" questionId={q.id} drillId={drill.id} answer={value} label={res.correct ? 'Nur tushuntirsin' : 'Nega xato? Nur tushuntiradi'} />
              <ReportButton questionId={q.id} />
            </div>
          </div>
        ) : (
          <div className="rv2-report">
            <ReportButton questionId={q.id} />
          </div>
        )}

        <div className="rv-dock dr-dock">
          {res ? (
            <button type="button" className={`btn dr-go ${res.correct ? 'ok' : 'no'}`} onClick={next} autoFocus={wide}>
              {res.result ? 'Natijani ko\'rish' : 'Davom etish'}
            </button>
          ) : (
            <button type="button" className="btn btn-primary dr-go" disabled={!isAnswered(value) || busy} onClick={() => void check()}>
              {busy ? 'Tekshirilmoqda…' : 'Tekshirish'}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div ref={top} className={`screen no-tab dr${result ? ' dr-done' : ''}`}>
      {body}
      {confirm && drill && (
        <Sheet onClose={() => setConfirm(false)} label="Mashqdan chiqish">
          <div className="title">Mashqni shu yerda tugatasizmi?</div>
          <p className="mut dr-confirm-p">
            {drill.answered} ta javobingiz saqlanadi. {Math.max(0, drill.size - drill.answered)} ta savol qoldi.
          </p>
          <div className="dr-confirm">
            <button type="button" className="btn btn-primary" onClick={() => (haptic('tap'), setConfirm(false))}>
              Davom etish
            </button>
            <button type="button" className="btn btn-outline" disabled={busy} onClick={() => void finishEarly()}>
              Tugatish
            </button>
          </div>
        </Sheet>
      )}
      {zoom && <ImageZoom src={zoom.src} alt={zoom.alt} onClose={() => setZoom(null)} />}
      {toast}
    </div>
  );
}
