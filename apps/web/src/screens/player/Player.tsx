import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { AttemptRes, AttemptView, ResultView, SectionPublic, QuestionPublic } from '@marra/shared';
import { ApiError, api } from '../../api';
import { closingConfirmation, haptic } from '../../telegram';
import { ErrorBox, Rich, Spinner, useApiErrorHandler, useBack } from '../../components/ui';
import { QuestionView, isAnswered } from './Question';
import './player.css';

type Flat = { q: QuestionPublic; s: SectionPublic };
const SAVE_MS = 5000;

function AudioOnce({ url, keyId }: { url: string; keyId: string }) {
  const k = `marra.heard.${keyId}`;
  const [state, setState] = useState<'idle' | 'play' | 'done'>(() => {
    try {
      return localStorage.getItem(k) ? 'done' : 'idle';
    } catch {
      return 'idle';
    }
  });
  const ref = useRef<HTMLAudioElement>(null);
  const play = () => {
    ref.current?.play().then(() => setState('play')).catch(() => setState('idle'));
  };
  const ended = () => {
    setState('done');
    try {
      localStorage.setItem(k, '1');
    } catch {
      /* noop */
    }
  };
  return (
    <div className="card between">
      <audio ref={ref} src={url} onEnded={ended} preload="auto" />
      <span>
        <b>Audio</b>
        <span className="small mut" style={{ display: 'block' }}>{state === 'done' ? 'Tinglandi — qayta ijro yo\'q' : state === 'play' ? 'Ijro etilmoqda… pauza yo\'q' : 'Faqat bir marta tinglanadi'}</span>
      </span>
      {state === 'idle' && <button className="btn btn-ink btn-sm" onClick={play}>Tinglash</button>}
    </div>
  );
}

export function Player() {
  const { attemptId } = useParams();
  const nav = useNavigate();
  const { handle, toast, show } = useApiErrorHandler();
  const [a, setA] = useState<AttemptView | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const dirty = useRef<Set<string>>(new Set());
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const [i, setI] = useState(0);
  const [flags, setFlags] = useState<Set<string>>(new Set());
  const [view, setView] = useState<'passage' | 'questions'>('questions');
  const [offset, setOffset] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [confirm, setConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const finished = useRef(false);
  useBack(null);

  const goResult = useCallback((id: string) => {
    finished.current = true;
    closingConfirmation(false);
    nav(`/result/${id}`, { replace: true });
  }, [nav]);

  useEffect(() => {
    api<AttemptRes>(`/attempts/${attemptId}`)
      .then((r) => {
        if (r.status === 'submitted') return goResult((r as ResultView).attemptId);
        setA(r);
        setAnswers(r.answers ?? {});
        setOffset(Date.parse(r.serverNow) - Date.now());
        closingConfirmation(true);
      })
      .catch((e: Error) => setErr(e.message));
    return () => closingConfirmation(false);
  }, [attemptId, goResult]);

  const flat: Flat[] = useMemo(() => (a ? a.sections.flatMap((s) => s.questions.map((q) => ({ q, s }))) : []), [a]);

  const save = useCallback(async () => {
    if (!a || !dirty.current.size || finished.current) return true;
    const keys = [...dirty.current];
    const payload = Object.fromEntries(keys.map((k) => [k, answersRef.current[k]]));
    dirty.current = new Set();
    try {
      await api(`/attempts/${a.id}/answers`, { method: 'PUT', body: { answers: payload } });
      return true;
    } catch (e) {
      if (e instanceof ApiError && e.code === 'finished') {
        goResult(a.id);
        return false;
      }
      keys.forEach((k) => dirty.current.add(k)); // oflayn: keyingi safar qayta yuboriladi
      return false;
    }
  }, [a, goResult]);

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
      setSubmitting(false);
      handle(e);
    }
  }, [a, submitting, save, goResult, handle]);

  const left = a ? Math.max(0, Date.parse(a.deadlineAt) - (now + offset)) : 1;
  useEffect(() => {
    if (a && left <= 0 && !finished.current && !submitting) {
      show('Vaqt tugadi — test yakunlanmoqda');
      void submit();
    }
  }, [a, left, submitting, submit, show]);

  if (err) return <div className="screen no-tab"><ErrorBox error={err} /></div>;
  if (!a || !flat.length) return <Spinner />;

  const cur = flat[Math.min(i, flat.length - 1)];
  const setAnswer = (v: unknown) => {
    setAnswers((x) => ({ ...x, [cur.q.id]: v }));
    // Speaking javobini server o'zi saqlaydi (ovoz yuklanganda) — qayta yuborilmaydi
    if (cur.q.type !== 'speaking') dirty.current.add(cur.q.id);
  };
  const go = (n: number) => {
    void save();
    setI(Math.max(0, Math.min(flat.length - 1, n)));
    setView('questions');
    window.scrollTo(0, 0);
  };
  const mm = Math.floor(left / 60000);
  const ss = Math.floor((left % 60000) / 1000);
  const unanswered = flat.filter((f) => !isAnswered(answers[f.q.id])).length;
  const numeric = a.examCode === 'sat' && /math/i.test(cur.s.title + (cur.s.questions.length ? '' : ''));

  return (
    <div className="screen no-tab player">
      <div className="between">
        <span className={`timer${left < 5 * 60000 ? ' warn' : ''}`}>{mm}:{String(ss).padStart(2, '0')}</span>
        <button className="btn btn-ink" onClick={() => setConfirm(true)}>Yakunlash</button>
      </div>
      <div className="p-grid">
        {flat.map((f, n) => (
          <button key={f.q.id} className={`${isAnswered(answers[f.q.id]) ? 'a' : ''} ${flags.has(f.q.id) ? 'f' : ''} ${n === i ? 'c' : ''}`} onClick={() => go(n)} aria-label={`${n + 1}-savol`}>{n + 1}</button>
        ))}
      </div>
      {cur.s.audioUrl && <AudioOnce url={cur.s.audioUrl} keyId={`${a.id}.${cur.s.id}`} />}
      {cur.s.passage && (
        <div className="seg">
          <button className={view === 'passage' ? 'on' : ''} onClick={() => setView('passage')}>Matn</button>
          <button className={view === 'questions' ? 'on' : ''} onClick={() => setView('questions')}>Savollar</button>
        </div>
      )}
      {view === 'passage' && cur.s.passage ? (
        <div className="card p-passage">
          <div className="h">{cur.s.passage.title}</div>
          <Rich text={cur.s.passage.body} />
        </div>
      ) : (
        <>
          <div className="small mut" style={{ fontWeight: 700 }}>{cur.q.n}-savol · {cur.s.title}</div>
          <QuestionView key={cur.q.id} q={cur.q} value={answers[cur.q.id]} onChange={setAnswer} attemptId={a.id} numeric={numeric} />
        </>
      )}
      <div className="row p-nav">
        <button className={`btn btn-outline grow${flags.has(cur.q.id) ? ' flagged' : ''}`} onClick={() => setFlags((f) => { const n = new Set(f); n.has(cur.q.id) ? n.delete(cur.q.id) : n.add(cur.q.id); return n; })}>
          {flags.has(cur.q.id) ? 'Belgilangan' : 'Belgilash'}
        </button>
        {i < flat.length - 1 ? (
          <button className="btn btn-primary grow" onClick={() => go(i + 1)}>Keyingi</button>
        ) : (
          <button className="btn btn-primary grow" onClick={() => setConfirm(true)}>Yakunlash</button>
        )}
      </div>
      {i > 0 && <button className="back" onClick={() => go(i - 1)}>Oldingi savol</button>}
      {confirm && (
        <>
          <div className="dim" onClick={() => setConfirm(false)} />
          <div className="sheet">
            <div className="title">Testni yakunlaysizmi?</div>
            <div className="mut">{unanswered ? `${unanswered} ta savolga javob berilmagan.` : 'Barcha savollarga javob berdingiz.'} Yakunlangandan keyin javoblarni o'zgartirib bo'lmaydi.</div>
            <button className="btn btn-primary btn-block" disabled={submitting} onClick={submit}>{submitting ? 'Hisoblanmoqda…' : 'Yakunlash'}</button>
            <button className="btn btn-outline btn-block" onClick={() => setConfirm(false)}>Davom etish</button>
          </div>
        </>
      )}
      {toast}
    </div>
  );
}
