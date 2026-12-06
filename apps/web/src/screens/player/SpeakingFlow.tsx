/**
 * Speaking (IELTS / CEFR ketma-ket test): imtihonchi kabi boshqariladigan ketma-ketlik.
 * Har savol: qism, savol, rasmlar, FOR / AGAINST jadvali → tayyorlanish taymeri → signal → yozish o'zi boshlanadi
 * (katta taymer, ovoz darajasi, «Yakunlash») → 0 da o'zi to'xtaydi, fonda yuklanadi → keyingi savol. Orqaga yo'l yo'q.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ExamCode, QuestionPublic, SpeakingOptions } from '@marra/shared';
import { ApiError } from '../../api';
import { haptic } from '../../telegram';
import { Rich } from '../../components/ui';
import { readStore, writeStore } from '../../hooks';
import { isAnswered } from './Question';
import { clock } from './Flow';
import { audioCtx, chime, closeMic, levelReader, micAlive, micHelp, micProblem, openMic, startRecording, uploadSpeaking, type MicProblem, type Recording } from './recorder';

type Opts = SpeakingOptions & { imageUrls?: string[] };
const optsOf = (q: QuestionPublic): Opts | null => {
  const o = q.options as Partial<Opts> | null;
  if (!o || typeof o !== 'object' || Array.isArray(o) || typeof o.speakSec !== 'number' || !(o.speakSec > 0)) return null;
  return { part: String(o.part ?? ''), prepSec: typeof o.prepSec === 'number' && o.prepSec > 0 ? o.prepSec : 0, speakSec: o.speakSec, images: o.images, table: o.table, cue: o.cue, imageUrls: Array.isArray(o.imageUrls) ? o.imageUrls : [] };
};
/** Savolda taymerli Speaking variantlari bormi (yangi format). */
export const isTimedSpeaking = (q: QuestionPublic) => q.type === 'speaking' && optsOf(q) !== null;

/** Tayyorlanish vaqti bo'lmasa — savolni o'qib olish uchun qisqa oraliq. */
const LEAD_SEC = 4;
const MIN_REC_SEC = 3;

type Up = { state: 'up' | 'ok' | 'err'; blob?: Blob; seconds: number };
type Phase = 'intro' | 'prep' | 'rec' | 'stop' | 'end';
type Mic = { status: 'off' | 'asking' | 'on' | 'error'; problem: MicProblem | null };

/** Ovoz darajasi: 7 ta ustun, har kadrda (React qayta chizmaydi). */
function Meter({ stream, active }: { stream: MediaStream | null; active: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!stream || !active) return;
    const lr = levelReader(stream);
    if (!lr) return;
    const bars = [...(box.current?.querySelectorAll<HTMLElement>('i') ?? [])];
    const w = [0.55, 0.8, 0.95, 1, 0.95, 0.8, 0.55];
    let raf = 0;
    let lv = 0;
    const loop = () => {
      const v = lr.read();
      lv = v > lv ? v : lv * 0.86 + v * 0.14;
      bars.forEach((b, i) => (b.style.transform = `scaleY(${Math.max(0.12, Math.min(1, lv * w[i] * (0.85 + 0.3 * Math.random())))})`));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => (cancelAnimationFrame(raf), lr.close());
  }, [stream, active]);
  return (
    <div ref={box} className={`sp-meter${active ? ' on' : ''}`} aria-hidden>
      <i /><i /><i /><i /><i /><i /><i />
    </div>
  );
}

function MicHelpBox({ problem, onRetry, onSkip }: { problem: MicProblem; onRetry: () => void; onSkip?: () => void }) {
  const h = micHelp(problem);
  return (
    <div className="sp-mic-err" role="alert">
      <b>{h.title}</b>
      <ol>{h.steps.map((s) => <li key={s}>{s}</li>)}</ol>
      <div className="sp-row">
        <button type="button" className="btn btn-ink" onClick={onRetry}>Qayta urinish</button>
        {onSkip && <button type="button" className="btn btn-outline" onClick={onSkip}>Speakingsiz davom etish</button>}
      </div>
    </div>
  );
}

const partLabel = (exam: ExamCode, part: string) => (part ? `Part ${part}` : exam === 'cefr' ? 'Speaking' : 'Speaking');

export function SpeakingFlow({
  attemptId,
  storeKey,
  exam,
  questions,
  answers,
  onSaved,
  onFinish,
  onConflict,
  timeUp,
  finishing,
  onImage,
}: {
  attemptId: string;
  storeKey: string;
  exam: ExamCode;
  questions: QuestionPublic[];
  answers: Record<string, unknown>;
  onSaved: (q: QuestionPublic, v: unknown) => void;
  onFinish: () => void;
  onConflict: () => void;
  timeUp: boolean;
  finishing: boolean;
  onImage: (src: string, alt: string) => void;
}) {
  const N = questions.length;
  const posKey = `marra.spk.${storeKey}`;
  const [idx, setIdx] = useState(() => {
    const from = Math.max(0, readStore<number>(posKey, 0));
    let i = from;
    while (i < N && isAnswered(answers[questions[i].id])) i++;
    return i;
  });
  const [phase, setPhase] = useState<Phase>(() => (idx >= N ? 'end' : 'intro'));
  const [lead, setLead] = useState(false);
  const [until, setUntil] = useState(0);
  const [recFrom, setRecFrom] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [mic, setMic] = useState<Mic>({ status: 'off', problem: null });
  const [ups, setUps] = useState<Record<string, Up>>({});
  const [notes, setNotes] = useState('');
  const stream = useRef<MediaStream | null>(null);
  const rec = useRef<Recording | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const dead = useRef(false);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  useEffect(() => {
    dead.current = false; // React StrictMode: effekt qayta ishga tushadi
    return () => {
      dead.current = true;
      rec.current?.cancel();
      closeMic(stream.current);
      stream.current = null;
    };
  }, []);

  useEffect(() => {
    if (phase !== 'prep' && phase !== 'rec') return;
    const t = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(t);
  }, [phase]);

  const q = idx < N ? questions[idx] : null;
  const o = q ? optsOf(q) : null;
  const notesKey = q ? `marra.notes.${storeKey}.${q.id}` : '';
  const withNotes = exam === 'ielts' && !!o && o.part.trim().startsWith('2') && o.prepSec > 0;
  useEffect(() => setNotes(notesKey ? readStore<string>(notesKey, '') : ''), [notesKey]);

  const setUp = (id: string, u: Up) => setUps((x) => ({ ...x, [id]: u }));

  const doUpload = useCallback(
    async (qq: QuestionPublic, blob: Blob, seconds: number) => {
      for (let k = 0; k < 3; k++) {
        try {
          await uploadSpeaking(attemptId, qq.id, blob, seconds);
          if (dead.current) return;
          setUp(qq.id, { state: 'ok', seconds });
          onSaved(qq, { mediaId: 'saved', seconds });
          return;
        } catch (e) {
          if (dead.current) return;
          if (e instanceof ApiError && e.status === 409) {
            setUp(qq.id, { state: 'err', blob, seconds });
            onConflict();
            return;
          }
          if (e instanceof ApiError && e.status >= 400 && e.status < 500 && e.status !== 429) break;
          await new Promise((r) => setTimeout(r, 1500 * (k + 1)));
        }
      }
      if (!dead.current) setUp(qq.id, { state: 'err', blob, seconds });
    },
    [attemptId, onSaved, onConflict],
  );
  const enqueue = useCallback(
    (qq: QuestionPublic, blob: Blob, seconds: number) => {
      setUp(qq.id, { state: 'up', blob, seconds });
      queue.current = queue.current.then(() => doUpload(qq, blob, seconds));
    },
    [doUpload],
  );

  const ensureMic = useCallback(async (): Promise<boolean> => {
    if (micAlive(stream.current)) return true;
    closeMic(stream.current);
    stream.current = null;
    setMic({ status: 'asking', problem: null });
    try {
      stream.current = await openMic();
      if (dead.current) {
        closeMic(stream.current);
        return false;
      }
      setMic({ status: 'on', problem: null });
      return true;
    } catch (e) {
      setMic({ status: 'error', problem: micProblem(e) });
      return false;
    }
  }, []);

  const goPrep = useCallback(
    (i: number) => {
      writeStore(posKey, i);
      setIdx(i);
      if (i >= N) return setPhase('end');
      const op = optsOf(questions[i]);
      const sec = op && op.prepSec > 0 ? op.prepSec : LEAD_SEC;
      setLead(!(op && op.prepSec > 0));
      setUntil(Date.now() + sec * 1000);
      setNow(Date.now());
      setPhase('prep');
    },
    [N, posKey, questions],
  );

  const startRec = useCallback(async () => {
    const i = idx;
    const op = q ? optsOf(q) : null;
    if (!op) return goPrep(i + 1);
    setPhase('stop');
    if (!(await ensureMic())) return;
    if (dead.current || phaseRef.current !== 'stop') return;
    chime();
    haptic('tap');
    await new Promise((r) => setTimeout(r, 650));
    if (dead.current) return;
    try {
      rec.current = startRecording(stream.current!);
    } catch (e) {
      setMic({ status: 'error', problem: micProblem(e) });
      return;
    }
    const t = Date.now();
    setRecFrom(t);
    setUntil(t + op.speakSec * 1000);
    setNow(t);
    setPhase('rec');
  }, [idx, q, ensureMic, goPrep]);

  const stopRec = useCallback(
    async (toEnd = false) => {
      const r = rec.current;
      const qq = q;
      rec.current = null;
      setPhase('stop');
      if (r && qq) {
        try {
          const { blob, seconds } = await r.stop();
          enqueue(qq, blob, seconds);
        } catch {
          // bo'sh yozuv — javob yo'q deb o'tamiz
        }
      }
      if (dead.current) return;
      haptic('select');
      if (toEnd) {
        writeStore(posKey, N);
        setIdx(N);
        setPhase('end');
      } else goPrep(idx + 1);
    },
    [q, idx, N, posKey, enqueue, goPrep],
  );

  // taymerlar: tayyorlanish → yozish; yozish → to'xtatish
  const left = Math.max(0, until - now);
  useEffect(() => {
    if (phase === 'prep' && left <= 0) void startRec();
    else if (phase === 'rec' && left <= 0) void stopRec();
  }, [phase, left, startRec, stopRec]);

  // bosqich vaqti tugadi: yozuvni yakunlab, oxiriga
  useEffect(() => {
    if (!timeUp) return;
    if (phaseRef.current === 'rec') void stopRec(true);
    else if (phaseRef.current !== 'end' && phaseRef.current !== 'stop') {
      writeStore(posKey, N);
      setIdx(N);
      setPhase('end');
    }
  }, [timeUp, stopRec, posKey, N]);

  // oxirida: hammasi yuklangach o'zi davom etadi
  const list = Object.values(ups);
  const uploading = list.some((u) => u.state === 'up');
  const failed = questions.filter((x) => ups[x.id]?.state === 'err');
  const autoDone = useRef(false);
  useEffect(() => {
    if (phase !== 'end' || uploading || failed.length || autoDone.current || finishing) return;
    const t = setTimeout(() => {
      autoDone.current = true;
      onFinish();
    }, 1200);
    return () => clearTimeout(t);
  }, [phase, uploading, failed.length, finishing, onFinish]);

  const retryFailed = () => {
    haptic('tap');
    for (const x of failed) {
      const u = ups[x.id];
      if (u?.blob) enqueue(x, u.blob, u.seconds);
    }
  };

  const begin = async () => {
    audioCtx(); // foydalanuvchi bosganida — keyin signal chalinadi
    haptic('tap');
    if (await ensureMic()) goPrep(idx);
  };

  const total = o ? (phase === 'rec' ? o.speakSec : lead ? LEAD_SEC : o.prepSec) * 1000 : 1;
  const pct = Math.min(100, Math.max(0, 100 - (left / Math.max(1, total)) * 100));
  const recSec = Math.floor((now - recFrom) / 1000);
  const doneN = questions.filter((x) => ups[x.id]?.state === 'ok' || (!ups[x.id] && isAnswered(answers[x.id]))).length;

  const dots = (
    <div className="sp-dots" aria-label={`${Math.min(idx + 1, N)} / ${N} savol`}>
      {questions.map((x, i) => {
        const u = ups[x.id];
        const cls = i === idx && phase !== 'end' ? 'cur' : u?.state === 'err' ? 'err' : u?.state === 'up' ? 'up' : u?.state === 'ok' || isAnswered(answers[x.id]) ? 'ok' : i < idx ? 'skip' : '';
        return <i key={x.id} className={cls} />;
      })}
    </div>
  );

  if (phase === 'intro')
    return (
      <div className="sp">
        <div className="sp-in">
          {dots}
          <div className="sp-card sp-intro">
            <span className="fl-k">Speaking · {N} savol</span>
            <b className="fl-title">Imtihonchi bilan suhbat kabi</b>
            <ol className="sp-steps">
              <li>Savol va rasm ko'rsatiladi, tayyorlanish vaqti boshlanadi{exam === 'cefr' ? ' (faqat 7- va 8-savolda 1 daqiqa)' : ''}.</li>
              <li>Signal chalinadi — yozish o'zi boshlanadi. Katta taymer gapirish vaqtini ko'rsatadi.</li>
              <li>Vaqt tugaganda yozish to'xtaydi va keyingi savolga o'tiladi. Orqaga qaytib bo'lmaydi.</li>
            </ol>
            <div className="sp-check">
              <Meter stream={stream.current} active={mic.status === 'on'} />
              <span className="small">
                {mic.status === 'on' ? "Mikrofon ishlayapti — biror narsa deb ko'ring, ustunlar harakatlanadi." : mic.status === 'asking' ? "Ruxsat so'ralmoqda — «Ruxsat berish»ni tanlang." : 'Boshlashdan oldin mikrofonga ruxsat bering. Tinch joyda, telefonni yaqin tuting.'}
              </span>
            </div>
            {mic.status === 'error' && mic.problem ? (
              <MicHelpBox problem={mic.problem} onRetry={() => void ensureMic()} onSkip={onFinish} />
            ) : mic.status === 'on' ? (
              <button type="button" className="btn btn-primary btn-block" onClick={begin}>{idx > 0 ? `${idx + 1}-savoldan davom etish` : 'Boshlash'}</button>
            ) : (
              <button type="button" className="btn btn-primary btn-block" onClick={() => (audioCtx(), void ensureMic())}>{mic.status === 'asking' ? "Ruxsat kutilmoqda — qayta so'rash" : 'Mikrofonni yoqish'}</button>
            )}
          </div>
        </div>
      </div>
    );

  if (phase === 'end' || !q || !o)
    return (
      <div className="sp">
        <div className="sp-in">
          {dots}
          <div className="sp-card sp-intro">
            <span className="fl-k">Speaking</span>
            <b className="fl-title">{uploading ? 'Javoblar yuborilmoqda…' : failed.length ? "Ba'zi javoblar yuborilmadi" : timeUp ? 'Vaqt tugadi' : 'Speaking yakunlandi'}</b>
            <span className="mut">{doneN} / {N} javob saqlandi{uploading ? ' · kuting' : ''}</span>
            {uploading && <div className="spinner" style={{ margin: '8px auto' }} />}
            {!uploading && failed.length > 0 && (
              <>
                <span className="small mut">Internet aloqasini tekshirib, qayta yuboring. Yuborilmagan javoblar baholanmaydi.</span>
                <button type="button" className="btn btn-primary btn-block" onClick={retryFailed}>Qayta yuborish ({failed.length})</button>
                <button type="button" className="btn btn-outline btn-block" disabled={finishing} onClick={onFinish}>Yuborilmaganlarsiz davom etish</button>
              </>
            )}
            {!uploading && !failed.length && <button type="button" className="btn btn-primary btn-block" disabled={finishing} onClick={onFinish}>{finishing ? 'Davom etmoqda…' : 'Davom etish'}</button>}
          </div>
        </div>
      </div>
    );

  const imgs = o.imageUrls ?? [];
  const rec2 = phase === 'rec';
  const stopping = phase === 'stop';
  return (
    <div className={`sp ${phase}`}>
      <div className="sp-in">
        {dots}
        <div className="sp-head">
          <span className="sp-part">{partLabel(exam, o.part)}</span>
          <span className="small mut tnum">{idx + 1}-savol / {N}</span>
          <span className="grow" />
          {uploading && <span className="sp-upl"><span className="spinner sm" />yuborilmoqda</span>}
        </div>
        <div className="sp-q">
          <Rich className="pl-prompt" text={q.prompt} />
          {o.cue && o.cue.length > 0 && (
            <ul className="sp-cue">{o.cue.map((c) => <li key={c}>{c}</li>)}</ul>
          )}
        </div>
        {q.imageUrl && !imgs.length && (
          <button type="button" className="pl-figure" onClick={() => onImage(q.imageUrl!, '')} aria-label="Rasmni kattalashtirish">
            <img src={q.imageUrl} alt="" />
            <span className="pl-zoomhint">Kattalashtirish</span>
          </button>
        )}
        {imgs.length > 0 && (
          <div className={`sp-imgs n${Math.min(imgs.length, 4)}`}>
            {imgs.map((u, i) => (
              <button key={u} type="button" className="pl-figure" onClick={() => onImage(u, `${i + 1}-rasm`)} aria-label={`${i + 1}-rasmni kattalashtirish`}>
                <img src={u} alt={`${i + 1}-rasm`} />
                <span className="pl-zoomhint">{imgs.length > 1 ? `${i + 1}-rasm` : 'Kattalashtirish'}</span>
              </button>
            ))}
          </div>
        )}
        {o.table && (
          <div className="sp-table">
            <div className="for">
              <b>FOR</b>
              <ul>{o.table.for.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
            <div className="against">
              <b>AGAINST</b>
              <ul>{o.table.against.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
          </div>
        )}
        {withNotes && (
          <label className="sp-notes">
            <span className="pl-flabel">Qoralama (baholanmaydi)</span>
            <textarea
              className="pl-ta"
              value={notes}
              onChange={(e) => (setNotes(e.target.value), writeStore(notesKey, e.target.value || null))}
              placeholder="Asosiy fikrlar: kim, nima, qachon, nega…"
              spellCheck={false}
              aria-label="Qoralama"
            />
          </label>
        )}
      </div>
      <div className={`sp-dock ${phase}`}>
        <div className="sp-dockin">
          {mic.status === 'error' && mic.problem ? (
            <MicHelpBox problem={mic.problem} onRetry={() => void startRec()} onSkip={() => void stopRec(true)} />
          ) : (
            <>
              <div className="sp-stage">
                <span className="sp-k">{rec2 ? (
                  <><span className="sp-dot" aria-hidden />Yozilmoqda · gapiring</>
                ) : stopping ? 'Signal…' : lead ? "Savolni o'qing" : 'Tayyorlanish vaqti'}</span>
                <b className="sp-big tnum" role="timer" aria-label={`${rec2 ? 'Gapirish' : 'Tayyorlanish'}: ${clock(left)}`}>{stopping ? clock(0) : clock(left)}</b>
                <div className="sp-track" aria-hidden><i style={{ width: `${stopping ? 100 : pct}%` }} /></div>
              </div>
              <div className="sp-ctl">
                {rec2 ? (
                  <>
                    <Meter stream={stream.current} active />
                    <button type="button" className="btn btn-white" disabled={recSec < MIN_REC_SEC} onClick={() => void stopRec()}>Yakunlash</button>
                  </>
                ) : (
                  <span className="small sp-hint">{stopping ? 'Yozish boshlanmoqda…' : lead ? 'Signaldan keyin javob bering' : `Signaldan keyin ${o.speakSec >= 90 ? `${Math.round(o.speakSec / 60)} daqiqa` : `${o.speakSec} soniya`} gapirasiz`}</span>
                )}
                {phase === 'prep' && !lead && o.prepSec >= 10 && left > 3000 && (
                  <button type="button" className="btn btn-white" onClick={() => setUntil(Date.now())}>Tayyorman</button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
