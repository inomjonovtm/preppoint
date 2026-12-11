import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { meHasExamPro } from '@marra/shared';
import type { SpeakingAnswerReq, SpeakingAnswerRes, SpeakingDoneTurn, SpeakingExam, SpeakingHistoryRes, SpeakingSessionView, SpeakingStartRes, SpeakingTurnView } from '@marra/shared';
import { ApiError, PaywallError, api } from '../api';
import { useSession } from '../session';
import { backButton, closingConfirmation, haptic } from '../telegram';
import { ErrorBox, SecHead, Spinner, fmtDayStr, useBack, usePaywall } from '../components/ui';
import { ConfirmSheet } from '../components/controls';
import { Chevron } from '../components/icons';
import { readStore, useLoad, writeStore } from '../hooks';
import * as eng from './speaking/engine';
import { SpeakingResultView } from './speaking/SpeakingResultView';
import { IcMic } from './speaking/EntryCard';
import './speaking/speaking.css';

/**
 * AI Speaking imtihoni (IELTS / CEFR): /speaking — tanlash, format, mikrofon tekshiruvi, tarix;
 * /speaking/:id — imtihon (imtihonchi ovozi → tayyorlanish → signal → yozish → yuborish) va natija.
 * Server: apps/server/src/api/routes/speaking.ts; shartnoma: packages/shared/src/api.ts («AI Speaking»).
 */

const FORMAT: Record<SpeakingExam, { title: string; meta: string; parts: [string, string, string][]; grade: string }> = {
  ielts: {
    title: 'IELTS Speaking',
    meta: '11–14 daqiqa · 3 qism',
    parts: [
      ['1', "O'zingiz, uyingiz va qiziqishlaringiz haqida savollar", '4–5 daqiqa'],
      ['2', 'Karta: 1 daqiqa tayyorlanish, 2 daqiqagacha gapirish', '3–4 daqiqa'],
      ['3', '2-qism mavzusida chuqurroq muhokama', '4–5 daqiqa'],
    ],
    grade: "Baho rasmiy mezonlar bo'yicha: Fluency, Lexical Resource, Grammar va Pronunciation (0–9).",
  },
  cefr: {
    title: 'CEFR Multilevel Speaking',
    meta: '~15 daqiqa · 8 savol',
    parts: [
      ['1.1', '3 ta shaxsiy savol', '30 s dan'],
      ['1.2', 'Ikki rasm: tasvirlash va fikr', '45 + 30 + 30 s'],
      ['2', 'Rasm va 3 ta savol', '1 + 2 daqiqa'],
      ['3', 'FOR / AGAINST jadvali', '1 + 2 daqiqa'],
    ],
    grade: "Baho rasmiy bloklar bo'yicha (5 / 5 / 5 / 6) → 0–75 ball va daraja.",
  },
};
const TOPICS: [string, string][] = [
  ['', 'Tasodifiy'],
  ['technology', 'Texnologiya'],
  ['education', "Ta'lim"],
  ['travel', 'Sayohat'],
  ['the environment', 'Atrof-muhit'],
  ['sport and health', 'Sport'],
  ['work and careers', 'Ish'],
  ['art and culture', "San'at"],
];
const STATUS: Record<string, string> = { active: 'Davom etmoqda', grading: 'Baholanmoqda', failed: 'Baholashda xato', abandoned: "To'xtatilgan" };
const SHORT: Record<SpeakingExam, string> = { ielts: 'IELTS', cefr: 'CEFR' };
const sleep = (ms: number) => new Promise((r) => window.setTimeout(r, ms));
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

type Problem = { title: string; text: string };

// ───────────────────────────── Mikrofon tekshiruvi ─────────────────────────────

function MicCheck({ onProblem }: { onProblem: (p: Problem | null) => void }) {
  const [state, setState] = useState<'idle' | 'on' | 'ok'>('idle');
  const fill = useRef<HTMLElement>(null);
  const stop = useRef<(() => void) | null>(null);
  const heard = useRef(false);
  const end = useCallback(() => {
    stop.current?.();
    stop.current = null;
  }, []);
  useEffect(() => end, [end]);
  const run = async () => {
    haptic('tap');
    eng.unlockAudio();
    onProblem(null);
    let s: MediaStream;
    try {
      s = await eng.openMic();
    } catch (e) {
      onProblem(eng.MIC_HELP[e instanceof eng.MicError ? e.kind : 'other']);
      haptic('error');
      return;
    }
    heard.current = false;
    setState('on');
    const off = eng.meter(s, (v) => {
      if (fill.current) fill.current.style.transform = `scaleX(${Math.max(0.03, v)})`;
      if (v > 0.18 && !heard.current) {
        heard.current = true;
        setState('ok');
        haptic('success');
      }
    });
    const t = window.setTimeout(() => {
      end();
      setState((x) => (x === 'on' ? 'idle' : x));
    }, 12_000);
    stop.current = () => {
      window.clearTimeout(t);
      off();
      eng.closeMic(s);
    };
  };
  const live = !!stop.current;
  return (
    <section className="spk-mic" aria-label="Mikrofon tekshiruvi">
      <span className={`spk-mic-ic${state === 'ok' ? ' ok' : ''}`} aria-hidden><IcMic /></span>
      <div className="spk-mic-body">
        <b>{state === 'ok' ? 'Ovozingiz eshitilyapti' : state === 'on' ? "Biror narsa ayting…" : 'Mikrofonni tekshiring'}</b>
        <div className="spk-meter" aria-hidden><i ref={fill} /></div>
        <span className="small mut">Jim joyda, telefonni og'zingizdan 20–30 sm uzoqda tuting.</span>
      </div>
      <button type="button" className="btn btn-well btn-sm" onClick={() => (live ? (end(), setState('idle')) : run())}>
        {live ? "To'xtatish" : state === 'ok' ? 'Yana' : 'Tekshirish'}
      </button>
    </section>
  );
}

// ───────────────────────────── /speaking ─────────────────────────────

export function SpeakingHome() {
  useBack('/ustoz');
  const nav = useNavigate();
  const loc = useLocation();
  const { me } = useSession();
  const paywall = usePaywall();
  const [exam, setExam] = useState<SpeakingExam>(() => (new URLSearchParams(loc.search).get('exam') === 'cefr' ? 'cefr' : 'ielts'));
  const [topic, setTopic] = useState('');
  const hist = useLoad(() => api<SpeakingHistoryRes>('/speaking/sessions'), []);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [leave, setLeave] = useState<string | null>(null);
  const f = FORMAT[exam];
  const h = hist.data;
  const left = h ? Math.max(0, h.perDay - h.usedToday) : null;

  const start = async () => {
    haptic('tap');
    if (!meHasExamPro(me, exam)) return paywall('ai', exam);
    eng.unlockAudio();
    setProblem(null);
    setBusy(true);
    try {
      eng.closeMic(await eng.openMic());
    } catch (e) {
      setBusy(false);
      setProblem(eng.MIC_HELP[e instanceof eng.MicError ? e.kind : 'other']);
      haptic('error');
      return;
    }
    try {
      const r = await api<SpeakingStartRes>('/speaking/sessions', { body: { exam, ...(topic ? { topic } : {}) } });
      nav(`/speaking/${r.session.id}`, { state: { start: r } });
    } catch (e) {
      setBusy(false);
      haptic('error');
      if (e instanceof PaywallError) return paywall('ai', exam);
      if (e instanceof ApiError && e.code === 'active_session') return nav(`/speaking/${(e.details as { id: string }).id}`);
      if (e instanceof ApiError && e.status === 503) return setProblem({ title: 'AI imtihonchi hozircha ishlamayapti', text: "Birozdan keyin qayta urinib ko'ring. Bu urinish kunlik limitga kirmadi." });
      if (e instanceof ApiError && e.code === 'daily_limit') return setProblem({ title: 'Bugungi limit tugadi', text: e.message });
      setProblem({ title: 'Imtihon boshlanmadi', text: e instanceof Error ? e.message : String(e) });
    }
  };

  const abandon = async (id: string) => {
    setLeave(null);
    try {
      await api(`/speaking/sessions/${id}/abandon`, { method: 'POST' });
    } finally {
      hist.reload();
    }
  };

  return (
    <div className={`screen st spk-home ${exam}`}>
      <div className="page-h">
        <h1 className="page-t"><small>Ovozli AI imtihonchi</small>AI Speaking</h1>
      </div>
      <div className="spk-cols">
        <div className="spk-main">
          {h?.activeId && (
            <div className="spk-resume">
              <div>
                <b>Tugallanmagan imtihon bor</b>
                <span className="small">Shu joydan davom ettirishingiz mumkin.</span>
              </div>
              <div className="row">
                <button type="button" className="btn btn-sm btn-white" onClick={() => setLeave(h.activeId)}>Yopish</button>
                <button type="button" className="btn btn-sm btn-ink" onClick={() => (haptic('tap'), nav(`/speaking/${h.activeId}`))}>Davom ettirish</button>
              </div>
            </div>
          )}

          <div className="spk-pick" role="radiogroup" aria-label="Imtihon">
            {(['ielts', 'cefr'] as SpeakingExam[]).map((e) => (
              <button key={e} type="button" role="radio" aria-checked={exam === e} className={`spk-pick-b ${e}${exam === e ? ' on' : ''}`} onClick={() => (haptic('select'), setExam(e))}>
                <b>{SHORT[e]}</b>
                <span>{e === 'ielts' ? 'Speaking · 3 qism' : 'Multilevel · 8 savol'}</span>
              </button>
            ))}
          </div>

          <section className="card spk-format" aria-labelledby="spk-f-h">
            <div className="between">
              <h2 id="spk-f-h" className="card-t" style={{ margin: 0 }}>{f.title}</h2>
              <span className="pill">{f.meta}</span>
            </div>
            <ol className="spk-parts">
              {f.parts.map(([p, what, time]) => (
                <li key={p}>
                  <span className="spk-pn">{p}</span>
                  <span className="grow">{what}</span>
                  <span className="small mut tnum">{time}</span>
                </li>
              ))}
            </ol>
            <p className="small mut">
              {f.grade} Imtihonchi savolni ovoz bilan beradi, javob vaqti tugaganda yozish o'zi to'xtaydi. Savolni bir marta qayta eshitish mumkin.
              {exam === 'cefr' ? ' Rasmlar hozircha matnli tavsif ko\'rinishida («Rasm tavsifi»).' : ''}
            </p>
          </section>

          <section className="stack8" aria-labelledby="spk-t-h">
            <SecHead id="spk-t-h" title="Mavzu">
              <span className="small mut">ixtiyoriy</span>
            </SecHead>
            <div className="chips" role="radiogroup" aria-label="Mavzu">
              {TOPICS.map(([v, label]) => (
                <button key={label} type="button" role="radio" aria-checked={topic === v} className={`chip${topic === v ? ' on' : ''}`} onClick={() => (haptic('select'), setTopic(v))}>{label}</button>
              ))}
            </div>
          </section>

          <MicCheck onProblem={setProblem} />

          {problem && (
            <div className="spk-problem" role="alert">
              <b>{problem.title}</b>
              <p>{problem.text}</p>
            </div>
          )}

          <button type="button" className="btn btn-primary btn-block spk-go" onClick={start} disabled={busy || left === 0}>
            {busy ? 'Imtihonchi tayyorlanmoqda…' : meHasExamPro(me, exam) ? 'Boshlash' : "Boshlash · Pro"}
          </button>
          {h && meHasExamPro(me, exam) && <p className="small mut center spk-limit">{left ? `Bugun yana ${left} ta imtihon topshirishingiz mumkin` : 'Bugungi imtihonlar tugadi — ertaga yana'}</p>}
        </div>

        <aside className="spk-side stack8" aria-labelledby="spk-h-h">
          <SecHead id="spk-h-h" title="Tarix" />
          {hist.error && <ErrorBox error={hist.error} retry={hist.reload} />}
          {!h && !hist.error && <Spinner />}
          {h && h.items.length === 0 && <div className="card mut small">Hali imtihon topshirmadingiz. Birinchi natijangiz shu yerda ko'rinadi.</div>}
          {h && h.items.length > 0 && (
            <div className="spk-hist">
              {h.items.map((it) => (
                <Link key={it.id} to={`/speaking/${it.id}`} className="spk-hrow" onClick={() => haptic('tap')}>
                  <span className={`spk-hx ${it.exam}`}>{SHORT[it.exam]}</span>
                  <span className="tc-body">
                    <span className="tc-t">{it.display ? (it.exam === 'cefr' ? `${it.display}${it.level ? ` · ${it.level}` : ''}` : `Band ${it.display}`) : STATUS[it.status] ?? it.status}</span>
                    <span className="tc-s">{fmtDayStr(it.createdAt.slice(0, 10))}</span>
                  </span>
                  <span className="go" aria-hidden><Chevron /></span>
                </Link>
              ))}
            </div>
          )}
        </aside>
      </div>
      {leave && (
        <ConfirmSheet title="Imtihonni yopasizmi?" text="Tugallanmagan imtihon yopiladi va baholanmaydi. Bugungi limitdan qaytarilmaydi." confirm="Yopish" danger onConfirm={() => abandon(leave)} onClose={() => setLeave(null)} />
      )}
    </div>
  );
}

// ───────────────────────────── Imtihon ─────────────────────────────

type Phase = 'gate' | 'listen' | 'gap' | 'prep' | 'arm' | 'rec' | 'send' | 'error' | 'closing';
const GAP_SEC = 3;

const retryable = (e: unknown) => !(e instanceof ApiError) || (e.status >= 500 && e.status !== 503) || e.code === 'busy' || e.code === 'rate_limited';

async function postAnswer(id: string, body: SpeakingAnswerReq): Promise<SpeakingAnswerRes> {
  for (let i = 0; ; i++) {
    try {
      return await api<SpeakingAnswerRes>(`/speaking/sessions/${id}/answer`, { body });
    } catch (e) {
      if (!retryable(e) || i >= 2) throw e;
      await sleep(1500 * (i + 1));
    }
  }
}

function Progress({ v, turn }: { v: SpeakingSessionView; turn: SpeakingTurnView | null }) {
  const idx = turn ? v.parts.findIndex((p) => p.part === turn.part) : v.parts.length;
  return (
    <div className="spk-prog" aria-label={`Imtihon: ${v.progress.answered} / ${v.progress.total}`}>
      <div className="spk-segs">
        {v.parts.map((p, i) => (
          <span key={p.part} className={`spk-seg${i < idx ? ' done' : i === idx ? ' on' : ''}`}>
            <i />
            <em>{p.label}</em>
          </span>
        ))}
      </div>
    </div>
  );
}

function Material({ t }: { t: SpeakingTurnView }) {
  return (
    <>
      {t.cue && (
        <div className="spk-cue">
          <span className="spk-tag">Karta</span>
          <b>{t.cue.topic}</b>
          <span className="small">You should say:</span>
          <ul>
            {t.cue.bullets.map((b, i) => <li key={i}>{b}</li>)}
          </ul>
        </div>
      )}
      {t.images && (
        <div className={`spk-imgs n${t.images.length}`}>
          {t.images.map((im, i) =>
            im.url ? (
              <figure key={i} className="spk-img photo">
                <img src={im.url} alt={im.title} />
                <figcaption>{im.title}</figcaption>
              </figure>
            ) : (
              <figure key={i} className="spk-img">
                <span className="spk-tag">Rasm tavsifi{t.images!.length > 1 ? ` · ${i + 1}` : ''}</span>
                <b>{im.title}</b>
                <p>{im.description}</p>
              </figure>
            ),
          )}
        </div>
      )}
      {t.questions && (
        <ol className="spk-qs">
          {t.questions.map((q, i) => <li key={i}>{q}</li>)}
        </ol>
      )}
      {t.table && (
        <div className="spk-table">
          <p className="spk-stmt">{t.table.statement}</p>
          <div className="spk-cols2">
            <div>
              <span className="spk-tag">FOR</span>
              <ul>{t.table.for.map((x, i) => <li key={i}>{x}</li>)}</ul>
            </div>
            <div>
              <span className="spk-tag">AGAINST</span>
              <ul>{t.table.against.map((x, i) => <li key={i}>{x}</li>)}</ul>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function Runner({ initial, onFinish, onLeave }: { initial: SpeakingSessionView; onFinish: (v: SpeakingSessionView) => void; onLeave: () => void }) {
  const paywall = usePaywall();
  const [view, setView] = useState(initial);
  const [turn, setTurn] = useState<SpeakingTurnView | null>(initial.current);
  const [phase, setPhase] = useState<Phase>('gate');
  const [left, setLeft] = useState(0);
  const [replayed, setReplayed] = useState(false);
  const [hide, setHide] = useState<boolean>(() => readStore('marra.spk.hide', false));
  const [notes, setNotes] = useState('');
  const [problem, setProblem] = useState<(Problem & { retry: 'send' | 'mic' }) | null>(null);
  const [closing, setClosing] = useState<SpeakingDoneTurn | null>(null);
  const level = useRef<HTMLElement>(null);
  const alive = useRef(true);
  const cur = useRef<SpeakingTurnView | null>(initial.current);
  const stopClip = useRef<(() => void) | null>(null);
  const timer = useRef<number | null>(null);
  const recorder = useRef<{ stop: () => Promise<eng.Recording> } | null>(null);
  const mic = useRef<MediaStream | null>(null);
  const stopMeter = useRef<(() => void) | null>(null);
  const pending = useRef<{ turnId: string; rec: eng.Recording } | null>(null);
  const finishing = useRef(false);
  const viewRef = useRef(view);
  viewRef.current = view;

  const clearTimer = () => {
    if (timer.current !== null) window.clearInterval(timer.current);
    timer.current = null;
  };
  const countdown = (sec: number, then: () => void) => {
    clearTimer();
    const end = Date.now() + sec * 1000;
    const tick = () => {
      const s = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(s);
      if (s <= 0) {
        clearTimer();
        then();
      }
    };
    tick();
    timer.current = window.setInterval(tick, 200);
  };
  const stopAll = () => {
    clearTimer();
    stopClip.current?.();
    stopClip.current = null;
    stopMeter.current?.();
    stopMeter.current = null;
    const r = recorder.current;
    recorder.current = null;
    if (r) void r.stop();
    eng.closeMic(mic.current);
    mic.current = null;
  };

  const listen = (t: SpeakingTurnView, done: () => void) => {
    stopClip.current?.();
    stopClip.current = null;
    const ok = () => alive.current && cur.current?.id === t.id;
    if (!t.audioUrl || !eng.audioReady()) {
      window.setTimeout(() => ok() && done(), 1500);
      return;
    }
    eng
      .loadClip(t.audioUrl)
      .then((buf) => {
        if (ok()) stopClip.current = eng.playClip(buf, () => ok() && done());
      })
      .catch(() => ok() && done());
  };

  const afterListen = (t: SpeakingTurnView) => {
    if (t.prepSec > 0) {
      setPhase('prep');
      countdown(t.prepSec, () => void beginRec(t));
    } else {
      setPhase('gap');
      countdown(GAP_SEC, () => void beginRec(t));
    }
  };

  const run = (t: SpeakingTurnView) => {
    cur.current = t;
    finishing.current = false;
    setTurn(t);
    setReplayed(false);
    setNotes('');
    setProblem(null);
    setPhase('listen');
    listen(t, () => afterListen(t));
  };

  const replay = () => {
    const t = cur.current;
    if (!t || replayed || !t.audioUrl) return;
    haptic('tap');
    setReplayed(true);
    if (phase === 'gap') {
      clearTimer();
      setPhase('listen');
      listen(t, () => afterListen(t));
    } else listen(t, () => undefined); // tayyorlanish vaqti davom etadi
  };

  async function beginRec(t: SpeakingTurnView) {
    clearTimer();
    stopClip.current?.();
    stopClip.current = null;
    if (finishing.current || !alive.current) return;
    setPhase('arm');
    let s: MediaStream;
    try {
      s = await eng.openMic();
    } catch (e) {
      if (!alive.current) return;
      setProblem({ ...eng.MIC_HELP[e instanceof eng.MicError ? e.kind : 'other'], retry: 'mic' });
      setPhase('error');
      haptic('error');
      return;
    }
    if (!alive.current || cur.current?.id !== t.id) return eng.closeMic(s);
    mic.current = s;
    eng.chime();
    await sleep(420);
    if (!alive.current || cur.current?.id !== t.id) return;
    recorder.current = eng.record(s);
    stopMeter.current = eng.meter(s, (v) => {
      if (level.current) level.current.style.transform = `scaleX(${Math.max(0.03, v)})`;
    });
    setPhase('rec');
    haptic('tap');
    countdown(t.speakSec, () => void finishRec(t));
  }

  async function finishRec(t: SpeakingTurnView) {
    if (finishing.current) return;
    finishing.current = true;
    clearTimer();
    stopMeter.current?.();
    stopMeter.current = null;
    const r = recorder.current;
    recorder.current = null;
    if (!r) return;
    setPhase('send');
    const rec = await r.stop();
    eng.closeMic(mic.current);
    mic.current = null;
    pending.current = { turnId: t.id, rec };
    haptic('success');
    await send();
  }

  const finish = (d: SpeakingDoneTurn, v: SpeakingSessionView) => {
    cur.current = null;
    setTurn(null);
    setClosing(d);
    setPhase('closing');
    closingConfirmation(false);
    const done = () => alive.current && onFinish(v);
    if (d.audioUrl && eng.audioReady())
      eng
        .loadClip(d.audioUrl)
        .then((b) => {
          if (alive.current) stopClip.current = eng.playClip(b, () => window.setTimeout(done, 500));
        })
        .catch(() => window.setTimeout(done, 1500));
    else window.setTimeout(done, 2500);
  };

  async function send() {
    const p = pending.current;
    if (!p) return;
    setPhase('send');
    setProblem(null);
    try {
      const data = await eng.blobToBase64(p.rec.blob);
      const res = await postAnswer(viewRef.current.id, { turnId: p.turnId, mime: p.rec.mime, data, seconds: p.rec.seconds });
      if (!alive.current) return;
      pending.current = null;
      setView(res.session);
      if (res.turn.done) finish(res.turn, res.session);
      else run(res.turn);
    } catch (e) {
      if (!alive.current) return;
      haptic('error');
      if (e instanceof ApiError && (e.code === 'stale_turn' || e.code === 'not_active')) {
        try {
          const v = await api<SpeakingSessionView>(`/speaking/sessions/${viewRef.current.id}`);
          pending.current = null;
          setView(v);
          if (v.status === 'active' && v.current) return run(v.current);
          return onFinish(v);
        } catch {
          /* pastdagi xabar */
        }
      }
      if (e instanceof PaywallError) paywall('ai');
      const text =
        e instanceof ApiError && e.status === 503
          ? "AI imtihonchi hozircha ishlamayapti. Javobingiz saqlangan — birozdan keyin qayta yuboring."
          : e instanceof ApiError
            ? e.message
            : "Aloqa uzildi. Javobingiz telefoningizda saqlangan — internetni tekshirib, qayta yuboring.";
      setProblem({ title: 'Javob yuborilmadi', text, retry: 'send' });
      setPhase('error');
    }
  }

  useEffect(() => {
    alive.current = true;
    closingConfirmation(true);
    if (initial.current && eng.audioReady()) run(initial.current);
    return () => {
      alive.current = false;
      closingConfirmation(false);
      stopAll();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleHide = () => {
    haptic('select');
    setHide((h) => {
      writeStore('marra.spk.hide', !h);
      return !h;
    });
  };

  if (phase === 'closing' && closing)
    return (
      <div className="spk-run">
        <Progress v={view} turn={null} />
        <section className="spk-card spk-end">
          <span className="spk-who"><span className="spk-av speaking" aria-hidden><i /><i /><i /></span>Imtihonchi</span>
          <p className="spk-q">{closing.text}</p>
          <span className="small mut">Natija tayyorlanmoqda…</span>
        </section>
      </div>
    );
  if (!turn) return null;

  const isCefr = view.exam === 'cefr';
  const where = isCefr ? `${turn.n}-savol · ${view.parts.find((p) => p.part === turn.part)?.label ?? turn.part}` : `${turn.part}-qism`;
  const speaking = phase === 'listen';
  return (
    <div className="spk-run">
      <Progress v={view} turn={turn} />
      <section className="spk-card" aria-live="polite">
        <div className="between spk-card-h">
          <span className="spk-who">
            <span className={`spk-av${speaking ? ' speaking' : ''}`} aria-hidden><i /><i /><i /></span>
            Imtihonchi · <span className="tnum">{where}</span>
          </span>
          <button type="button" role="switch" aria-checked={!hide} className={`spk-sw${hide ? '' : ' on'}`} onClick={toggleHide}>
            <span className="small">Matn</span>
            <i aria-hidden />
          </button>
        </div>
        {hide ? <p className="spk-q hidden">Matn yashirilgan — imtihonchini tinglang</p> : <p className={`spk-q${turn.text.length > 140 ? ' long' : ''}${turn.text.length > 140 && phase !== 'listen' && phase !== 'gate' ? ' clamp' : ''}`}>{turn.text}</p>}
        <Material t={turn} />
      </section>

      {phase === 'gate' && (
        <section className="spk-panel">
          <b>{view.progress.answered ? 'Imtihonni davom ettiring' : 'Tayyormisiz?'}</b>
          <span className="small mut">Ovozni yoqing. Imtihonchi savolni o'qiydi, signaldan keyin javob bering.</span>
          <button type="button" className="btn btn-ink btn-block" onClick={() => (eng.unlockAudio(), haptic('tap'), run(turn))}>
            {view.progress.answered ? 'Davom ettirish' : 'Boshlash'}
          </button>
        </section>
      )}

      {phase === 'listen' && (
        <section className="spk-panel">
          <b>Imtihonchi gapirmoqda…</b>
          <span className="small mut">Savol tugagach signal chalinadi va yozish boshlanadi.</span>
        </section>
      )}

      {(phase === 'gap' || phase === 'prep') && (
        <section className="spk-panel">
          <span className="spk-k">{phase === 'prep' ? 'Tayyorlanish' : 'Javob boshlanishiga'}</span>
          <b className="spk-big tnum" aria-live="off">{phase === 'prep' ? mmss(left) : left}</b>
          {phase === 'prep' && turn.notes && (
            <label className="spk-notes">
              <span className="small mut">Qaydlar (faqat o'zingiz uchun)</span>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Kalit so'zlar, reja…" spellCheck={false} />
            </label>
          )}
          <button type="button" className="spk-recbtn" onClick={() => void beginRec(turn)}>
            <span className="spk-rec-c" aria-hidden><IcMic size={30} /></span>
            {phase === 'prep' ? 'Tayyorman' : 'Hozir boshlash'}
          </button>
          {turn.audioUrl && (
            <div className="spk-acts">
              <button type="button" className="btn btn-well btn-sm" onClick={replay} disabled={replayed}>
                {replayed ? 'Qayta eshitildi' : 'Qayta eshitish · 1'}
              </button>
            </div>
          )}
        </section>
      )}

      {phase === 'arm' && (
        <section className="spk-panel calm">
          <span className="spk-dots" aria-hidden><i /><i /><i /></span>
          <b>Mikrofon yoqilmoqda…</b>
          <span className="small mut">Signaldan keyin gapiring</span>
        </section>
      )}

      {phase === 'rec' && (
        <section className="spk-panel rec">
          <span className="spk-k"><span className="spk-dot" aria-hidden />Yozilmoqda</span>
          <b className="spk-big tnum" aria-live="off">{mmss(left)}</b>
          <div className="spk-meter big" aria-hidden><i ref={level} /></div>
          {turn.notes && notes && <p className="spk-notes-ro small">{notes}</p>}
          <button type="button" className="spk-recbtn on" onClick={() => void finishRec(turn)}>
            <span className="spk-rec-c" aria-hidden><i /></span>
            Javobni tugatish
          </button>
        </section>
      )}

      {phase === 'send' && (
        <section className="spk-panel calm">
          <span className="spk-dots" aria-hidden><i /><i /><i /></span>
          <b>Imtihonchi tinglamoqda…</b>
          <span className="small mut">Javobingiz qabul qilinmoqda</span>
        </section>
      )}

      {phase === 'error' && problem && (
        <section className="spk-panel" role="alert">
          <b>{problem.title}</b>
          <p className="small spk-ptext">{problem.text}</p>
          <button type="button" className="btn btn-ink btn-block" onClick={() => (problem.retry === 'send' ? void send() : (setProblem(null), void beginRec(turn)))}>
            {problem.retry === 'send' ? 'Qayta yuborish' : 'Qayta urinish'}
          </button>
          <button type="button" className="btn btn-outline btn-block" onClick={onLeave}>Chiqish</button>
        </section>
      )}
    </div>
  );
}

// ───────────────────────────── /speaking/:id ─────────────────────────────

export function SpeakingSession() {
  const { id = '' } = useParams();
  const loc = useLocation();
  const nav = useNavigate();
  const startState = (loc.state as { start?: SpeakingStartRes } | null)?.start;
  const [view, setView] = useState<SpeakingSessionView | null>(startState && startState.session.id === id ? startState.session : null);
  const [err, setErr] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const active = view?.status === 'active';
  const load = useCallback(() => {
    api<SpeakingSessionView>(`/speaking/sessions/${id}`)
      .then((v) => (setView(v), setErr(null)))
      .catch((e: Error) => setErr(e.message));
  }, [id]);
  useEffect(() => {
    if (!view || view.id !== id) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  useEffect(() => {
    if (view?.status !== 'grading') return;
    const t = window.setInterval(load, 4000);
    return () => window.clearInterval(t);
  }, [view?.status, load]);
  const back = useCallback(() => (active ? setConfirm(true) : nav('/speaking')), [active, nav]);
  // Telegram «Orqaga»: faol imtihonda — tasdiqlash
  useEffect(() => backButton(back), [back]);

  const regrade = async () => {
    setBusy(true);
    try {
      setView(await api<SpeakingSessionView>(`/speaking/sessions/${id}/grade`, { method: 'POST' }));
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };
  const abandon = async () => {
    setConfirm(false);
    try {
      await api(`/speaking/sessions/${id}/abandon`, { method: 'POST' });
    } catch {
      /* baribir chiqamiz */
    }
    nav('/speaking', { replace: true });
  };

  const exam = view?.exam ?? 'ielts';
  return (
    <div className={`screen no-tab spk-screen ${exam}`}>
      <div className="spk-top">
        <button type="button" className="back" onClick={back}>
          <svg width="8" height="14" viewBox="0 0 8 14" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M7 1L1 7l6 6" /></svg>
          {active ? 'Chiqish' : 'AI Speaking'}
        </button>
        {view && <span className="spk-top-t">{FORMAT[exam].title}</span>}
      </div>
      {err && <ErrorBox error={err} retry={load} />}
      {!view && !err && <Spinner />}
      {view && view.status === 'active' && view.current && <Runner key={view.id} initial={view} onFinish={setView} onLeave={() => setConfirm(true)} />}
      {view && view.status === 'grading' && (
        <section className="spk-card spk-wait" aria-live="polite">
          <span className="spk-dots" aria-hidden><i /><i /><i /></span>
          <b className="spk-wait-t">Natija tayyorlanmoqda</b>
          <p className="mut">Imtihonchi barcha javoblaringizni rasmiy mezonlar bo'yicha baholamoqda. Odatda 1 daqiqagacha. Ilovani yopsangiz ham natija botga keladi.</p>
        </section>
      )}
      {view && view.status === 'failed' && (
        <section className="spk-card spk-wait">
          <b className="spk-wait-t">Baholashda xato</b>
          <p className="mut">Javoblaringiz saqlangan. Qayta baholashni bosing.</p>
          <button type="button" className="btn btn-ink btn-block" disabled={busy} onClick={regrade}>Qayta baholash</button>
        </section>
      )}
      {view && view.status === 'abandoned' && (
        <section className="spk-card spk-wait">
          <b className="spk-wait-t">Imtihon to'xtatilgan</b>
          <p className="mut">Bu imtihon yakunlanmagan, shuning uchun baholanmadi.</p>
          <button type="button" className="btn btn-ink btn-block" onClick={() => nav(`/speaking?exam=${exam}`)}>Yangi imtihon</button>
        </section>
      )}
      {view && view.status === 'done' && view.result && <SpeakingResultView v={view} r={view.result} onRetake={() => (haptic('tap'), nav(`/speaking?exam=${exam}`))} />}
      {confirm && (
        <ConfirmSheet
          title="Imtihondan chiqasizmi?"
          text="Chiqsangiz, 2 soat ichida shu savoldan davom ettirishingiz mumkin. «Imtihonni yopish» — imtihon baholanmaydi."
          confirm="Chiqish"
          onConfirm={() => (setConfirm(false), nav('/speaking'))}
          onClose={() => setConfirm(false)}
        >
          <button type="button" className="btn btn-block btn-danger" onClick={abandon}>Imtihonni yopish</button>
        </ConfirmSheet>
      )}
    </div>
  );
}
