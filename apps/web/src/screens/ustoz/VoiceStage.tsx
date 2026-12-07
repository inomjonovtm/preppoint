/**
 * Ustoz Nur — ovozli rejim (minimal v2 maketi: «v2 · AI ustoz»). Ekranda faqat kerakligi:
 *  - jim: katta Nuqta, «Savolingizni ayting», mikrofon (chapda — yozib so'rash), pastda `footer` (AI tahlillar);
 *  - tinglayapti / o'ylayapti: Nuqta va bitta holat yozuvi;
 *  - javob: kichikroq Nuqta, javob katta harflarda (bosilsa — qayta eshittiradi), «Siz: …», markazda «To'xtatish».
 * Tayyor savollar to'plami yo'q. Mikrofon → POST /tutor/voice/stt → chat (`voice: true`) → POST /tutor/voice/tts;
 * Nuqta og'zi ovoz balandligiga mos (useAudioLevel). Avtomatik ijro to'xtatilsa — «Tinglash».
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { TutorChatMessage } from '@marra/shared';
import { apiFetch } from '../../api';
import { haptic } from '../../telegram';
import { Rich } from '../../components/ui';
import { NurFace, unlockAudio, useAudioLevel, type NurMode } from '../../components/nur';
import './voice.css';

const MAX_REC_MS = 60_000;
const MIN_BLOB = 1800;

function pickMime(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  return ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/webm'].find((m) => MediaRecorder.isTypeSupported?.(m)) ?? '';
}

export interface VoiceStageProps {
  msgs: TutorChatMessage[];
  busy: boolean;
  streaming: boolean;
  left: number;
  voice: { stt: boolean; tts: boolean };
  /** Savolni chatga yuborish (ovozdan kelgan bo'lsa — `fromVoice`). */
  onAsk: (text: string, fromVoice: boolean) => void;
  onStop: () => void;
  onTyping: () => void;
  onError: (e: unknown) => void;
  /** Oxirgi xabar savol yoki test kartasi bo'lsa — uni chizadi. */
  renderCard: (m: TutorChatMessage) => ReactNode;
  /** Jim holatda pastda (masalan, AI tahlillar). */
  footer?: ReactNode;
}

export function VoiceStage(p: VoiceStageProps) {
  const [rec, setRec] = useState(false);
  const [hearing, setHearing] = useState(false);
  const [heard, setHeard] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [loadingAudio, setLoadingAudio] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const timer = useRef(0);
  const audio = useRef<HTMLAudioElement | null>(null);
  const [audioEl, setAudioEl] = useState<HTMLAudioElement | null>(null);
  const urlRef = useRef<string | null>(null);
  const speakNext = useRef(false);
  const wasBusy = useRef(false);
  // shu ochilishdan oldingi xabarlar — tarix; ekranda faqat shu safargi javob
  const sessionFrom = useRef(p.msgs.length);
  const level = useAudioLevel(audioEl, playing);
  const audioRef = useCallback((el: HTMLAudioElement | null) => {
    audio.current = el;
    setAudioEl(el);
  }, []);

  const fresh = p.msgs.slice(sessionFrom.current);
  const last = fresh[fresh.length - 1];
  const answer = [...fresh].reverse().find((m) => m.role === 'assistant' && m.kind === 'text' && m.text) ?? null;
  const card = last && (last.kind === 'quiz' || last.kind === 'test') ? last : null;

  const stopAudio = useCallback(() => {
    const a = audio.current;
    if (a) {
      a.pause();
      a.currentTime = 0;
    }
    setPlaying(false);
  }, []);

  const speak = useCallback(
    async (text: string) => {
      if (!p.voice.tts || !text.trim()) return;
      setLoadingAudio(true);
      setBlocked(false);
      try {
        const res = await apiFetch('/tutor/voice/tts', { body: JSON.stringify({ text }), contentType: 'application/json' });
        const url = URL.createObjectURL(await res.blob());
        if (urlRef.current) URL.revokeObjectURL(urlRef.current);
        urlRef.current = url;
        const a = audio.current;
        if (!a) return;
        a.src = url;
        try {
          await a.play();
          setPlaying(true);
        } catch {
          setBlocked(true); // iOS / WebView avtomatik ijroni to'xtatdi — bitta bosish kerak
        }
      } catch (e) {
        p.onError(e);
      } finally {
        setLoadingAudio(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [p.voice.tts, p.onError],
  );

  // javob tugadi → ovoz chiqarish (savol shu ekrandan berilgan bo'lsa)
  useEffect(() => {
    if (wasBusy.current && !p.busy && speakNext.current) {
      speakNext.current = false;
      const t = [...p.msgs].reverse().find((m) => m.role === 'assistant' && m.kind === 'text' && m.text)?.text;
      if (t) void speak(t);
    }
    wasBusy.current = p.busy;
  }, [p.busy, p.msgs, speak]);

  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      if (recRef.current?.state === 'recording') recRef.current.stop();
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    [],
  );

  const ask = (text: string, fromVoice: boolean) => {
    stopAudio();
    speakNext.current = p.voice.tts;
    setHeard(text);
    p.onAsk(text, fromVoice);
  };

  const upload = async (blob: Blob) => {
    setHearing(true);
    try {
      const res = await apiFetch('/tutor/voice/stt', { body: blob, contentType: blob.type || 'audio/webm' });
      const { text } = (await res.json()) as { text: string };
      if (text?.trim()) ask(text.trim(), true);
    } catch (e) {
      p.onError(e);
    } finally {
      setHearing(false);
    }
  };

  const startRec = async () => {
    setNote(null);
    unlockAudio();
    stopAudio();
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setNote('Bu qurilmada mikrofon ishlamayapti — yozib so\'rang.');
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch {
      setNote('Mikrofonga ruxsat bering.');
      return;
    }
    const mime = pickMime();
    const r = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    const chunks: Blob[] = [];
    r.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    r.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      window.clearTimeout(timer.current);
      setRec(false);
      const blob = new Blob(chunks, { type: (r.mimeType || mime || 'audio/webm').split(';')[0] });
      if (blob.size < MIN_BLOB) {
        setNote('Juda qisqa — savolni ayting, so\'ng tugmani yana bosing.');
        return;
      }
      void upload(blob);
    };
    recRef.current = r;
    r.start();
    setRec(true);
    haptic('tap');
    timer.current = window.setTimeout(() => r.state === 'recording' && r.stop(), MAX_REC_MS);
  };

  const onMic = () => {
    if (rec) {
      haptic('tap');
      recRef.current?.stop();
      return;
    }
    if (p.busy || hearing) return;
    void startRec();
  };
  const onStop = () => {
    haptic('tap');
    stopAudio();
    if (p.busy) p.onStop();
  };

  const thinking = hearing || (p.busy && !p.streaming) || loadingAudio;
  const talking = playing || p.streaming;
  const mode: NurMode = rec ? 'listen' : thinking ? 'think' : talking ? 'talk' : 'idle';
  const status = rec ? 'Tinglayapman…' : hearing ? 'Eshitdim…' : p.busy && !p.streaming ? "O'ylayapman…" : null;
  const showAnswer = !!answer && !rec && !hearing && !(p.busy && !p.streaming);
  const quiet = !rec && !thinking && !talking && !answer && !card;
  const canStop = playing || p.busy;

  return (
    <div className="vs">
      <div className="vs-stage">
        <div className={`vs-face${quiet ? '' : ' small'}`}>
          <NurFace mode={mode} level={playing ? level : null} size={230} />
        </div>
        {status && <p className="vs-status" aria-live="polite">{status}</p>}
        {card ? (
          <div className="vs-card">{p.renderCard(card)}</div>
        ) : showAnswer ? (
          <button type="button" className="vs-say" onClick={() => (p.voice.tts && !p.busy ? (unlockAudio(), void speak(answer.text)) : undefined)} aria-label={p.voice.tts ? 'Javobni qayta eshitish' : undefined}>
            <Rich text={answer.text} />
          </button>
        ) : (
          quiet && <p className="vs-ask">Savolingizni ayting</p>
        )}
        {heard && !rec && (showAnswer || thinking) && <p className="vs-heard">Siz: «{heard}»</p>}
        {blocked && (
          <button type="button" className="vs-play" onClick={() => audio.current?.play().then(() => (setBlocked(false), setPlaying(true))).catch(() => undefined)}>
            Tinglash
          </button>
        )}
        {note && <p className="vs-note" role="alert">{note}</p>}
      </div>

      <div className="vs-controls">
        <button type="button" className="vs-side" aria-label="Yozib so'rash" onClick={p.onTyping}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
            <rect x="3" y="6" width="18" height="12" rx="3" />
            <path d="M7 10h1M11 10h1M15 10h1M8 14h8" />
          </svg>
        </button>
        {canStop ? (
          <button type="button" className="vs-mic" aria-label="To'xtatish" onClick={onStop}>
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
              <rect x="5" y="5" width="14" height="14" rx="3" fill="currentColor" />
            </svg>
          </button>
        ) : p.voice.stt ? (
          <button type="button" className={`vs-mic${rec ? ' rec' : ''}`} aria-label={rec ? 'Tugatish' : 'Gapirish'} aria-pressed={rec} onClick={onMic} disabled={hearing || p.left <= 0}>
            {rec && <span className="vs-ring" aria-hidden />}
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
              <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" stroke="none" />
              <path d="M5 11a7 7 0 0014 0M12 18v3" />
            </svg>
          </button>
        ) : (
          <button type="button" className="vs-mic off" onClick={p.onTyping}>
            Yozib so'rash
          </button>
        )}
        <span className="vs-side ghost" aria-hidden />
      </div>
      {p.left <= 0 && <p className="vs-note">Bugungi savollar tugadi — ertaga davom etamiz.</p>}

      {quiet && p.footer}
      <audio ref={audioRef} onEnded={() => setPlaying(false)} onPause={() => setPlaying(false)} preload="none" hidden />
    </div>
  );
}
