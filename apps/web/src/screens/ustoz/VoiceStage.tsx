/**
 * Ustoz Nur — ovozli rejim (maket: «Ustoz Nur — minimal yuz», Nuqta). Katta jonli Nuqta, javob matni (subtitr),
 * mikrofon tugmasi va ustoz xarakteri.
 *  - Mikrofon: bosiladi → yozadi (MediaRecorder, ≤ 60 s) → yana bosiladi → POST /tutor/voice/stt → matn chatga
 *    `voice: true` bilan ketadi (qisqa, og'zaki javob).
 *  - Javob tugagach: POST /tutor/voice/tts → audio; Nuqta og'zi ovoz balandligiga qarab ochiladi (useAudioLevel).
 *    Brauzer avtomatik ijroni to'xtatsa — «Tinglash» tugmasi.
 *  - Kalit yo'q (voice.stt / voice.tts = false): Nuqta baribir jonli (javob yozilayotganda «gapiradi»), mikrofon
 *    o'rniga «Yozib so'rash».
 * Holat: tinglayapti (yozish) → o'ylayapti (STT yoki javob boshlanmagan) → gapirmoqda (javob oqimi yoki audio) → jim.
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { TutorChatMessage, TutorPersona } from '@marra/shared';
import { apiFetch } from '../../api';
import { haptic } from '../../telegram';
import { Rich } from '../../components/ui';
import { NurFace, unlockAudio, useAudioLevel, type NurMode } from '../../components/nur';
import './voice.css';

const PERSONAS: [TutorPersona, string, string][] = [
  ['friend', "Do'stona", 'iliq, maqtaydi'],
  ['strict', 'Talabchan', 'qisqa va aniq'],
  ['coach', 'Murabbiy', "g'ayratli, ruhlantiradi"],
];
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
  persona: TutorPersona;
  chips: string[];
  onPersona: (p: TutorPersona) => void;
  /** Savolni chatga yuborish (ovozdan kelgan bo'lsa — `fromVoice`). */
  onAsk: (text: string, fromVoice: boolean) => void;
  onStop: () => void;
  onTyping: () => void;
  onError: (e: unknown) => void;
  /** Oxirgi xabar savol yoki test kartasi bo'lsa — uni chizadi. */
  renderCard: (m: TutorChatMessage) => ReactNode;
}

export function VoiceStage(p: VoiceStageProps) {
  const [rec, setRec] = useState(false);
  const [hearing, setHearing] = useState(false); // STT ketmoqda
  const [heard, setHeard] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [loadingAudio, setLoadingAudio] = useState(false);
  const [blocked, setBlocked] = useState<string | null>(null); // avtomatik ijro to'xtatildi — URL
  const [note, setNote] = useState<string | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const timer = useRef(0);
  const audio = useRef<HTMLAudioElement | null>(null);
  const [audioEl, setAudioEl] = useState<HTMLAudioElement | null>(null);
  const urlRef = useRef<string | null>(null);
  const speakNext = useRef(false);
  const wasBusy = useRef(false);
  const level = useAudioLevel(audioEl, playing);
  // ref funksiyasi barqaror bo'lsin (har renderda yangisi — null/el almashib, cheksiz qayta chizish)
  const audioRef = useCallback((el: HTMLAudioElement | null) => {
    audio.current = el;
    setAudioEl(el);
  }, []);

  const last = p.msgs[p.msgs.length - 1];
  const lastAnswer = [...p.msgs].reverse().find((m) => m.role === 'assistant' && m.kind === 'text' && m.text);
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
      setBlocked(null);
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
          setBlocked(url); // iOS/WebView avtomatik ijroni to'xtatdi — bitta bosish kerak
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
      recRef.current?.state === 'recording' && recRef.current.stop();
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    [],
  );

  const ask = (text: string, fromVoice: boolean) => {
    stopAudio();
    speakNext.current = p.voice.tts;
    setHeard(fromVoice ? text : null);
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
      setNote("Bu qurilmada mikrofon ishlamayapti — savolni yozib bering.");
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch {
      setNote('Mikrofonga ruxsat bering: Telegram yoki brauzer sozlamalarida.');
      return;
    }
    const mime = pickMime();
    const r = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    const chunks: Blob[] = [];
    r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    r.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      window.clearTimeout(timer.current);
      setRec(false);
      const blob = new Blob(chunks, { type: (r.mimeType || mime || 'audio/webm').split(';')[0] });
      if (blob.size < MIN_BLOB) {
        setNote("Juda qisqa — tugmani bosib, savolni ayting, so'ng yana bosing.");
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

  const mode: NurMode = rec ? 'listen' : hearing || (p.busy && !p.streaming) || loadingAudio ? 'think' : playing || p.streaming ? 'talk' : 'idle';
  const status = rec ? 'Tinglayapman…' : hearing ? 'Eshitdim, tushunyapman…' : p.busy && !p.streaming ? "O'ylayapman…" : loadingAudio ? 'Ovoz tayyorlanmoqda…' : playing || p.streaming ? 'Gapirmoqda' : 'Tayyor';
  const captionWho = (hearing || (p.busy && !p.streaming)) && heard ? 'Siz' : 'Ustoz Nur';
  const caption = captionWho === 'Siz' ? heard : lastAnswer?.text ?? null;

  return (
    <div className="vs">
      <div className="vs-personas" role="group" aria-label="Ustoz xarakteri">
        {PERSONAS.map(([id, name, sub]) => (
          <button key={id} type="button" aria-pressed={p.persona === id} className={p.persona === id ? 'on' : ''} onClick={() => (haptic('tap'), p.onPersona(id))}>
            <b>{name}</b>
            <small>{sub}</small>
          </button>
        ))}
      </div>

      <div className="vs-stage">
        <div className="vs-face">
          <NurFace mode={mode} level={playing ? level : null} size={220} />
        </div>
        <div className="vs-status" aria-live="polite">
          <i className={mode} />
          {status}
        </div>
        {card ? (
          <div className="vs-card">{p.renderCard(card)}</div>
        ) : (
          <div className="vs-caption">
            <span>{caption ? captionWho : 'Ustoz Nur'}</span>
            {caption ? (
              <div className="vs-text">
                <Rich text={caption} />
              </div>
            ) : (
              <p>Salom! Mikrofonni bosing va savolingizni ayting — men tushuntirib beraman.</p>
            )}
            {blocked && (
              <button type="button" className="vs-play" onClick={() => audio.current?.play().then(() => (setBlocked(null), setPlaying(true))).catch(() => undefined)}>
                Tinglash
              </button>
            )}
            {!blocked && lastAnswer && !p.busy && !playing && !loadingAudio && p.voice.tts && (
              <button type="button" className="vs-play ghost" onClick={() => (unlockAudio(), void speak(lastAnswer.text))}>
                Qayta tinglash
              </button>
            )}
          </div>
        )}
        {!p.busy && !rec && p.left > 0 && (
          <div className="vs-chips">
            {p.chips.slice(0, 3).map((c) => (
              <button key={c} type="button" onClick={() => (unlockAudio(), ask(c, false))}>
                {c}
              </button>
            ))}
          </div>
        )}
        {note && <div className="vs-note">{note}</div>}
      </div>

      <div className="vs-controls">
        <button type="button" className="vs-side" aria-label="Yozib so'rash" onClick={p.onTyping}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
            <rect x="3" y="6" width="18" height="12" rx="3" />
            <path d="M7 10h1M11 10h1M15 10h1M8 14h8" />
          </svg>
        </button>
        {p.voice.stt ? (
          <button type="button" className={`vs-mic${rec ? ' rec' : ''}`} aria-label={rec ? 'Tugatish' : 'Gapirish'} aria-pressed={rec} onClick={onMic} disabled={(p.busy || hearing) && !rec || p.left <= 0}>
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
        <button
          type="button"
          className="vs-side"
          aria-label="To'xtatish"
          onClick={() => {
            stopAudio();
            if (p.busy) p.onStop();
          }}
          disabled={!playing && !p.busy}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
            <rect x="5" y="5" width="14" height="14" rx="3" fill="currentColor" />
          </svg>
        </button>
      </div>
      <p className="vs-hint">
        {!p.voice.stt ? "Ovozli suhbat tez orada — hozircha savolni yozib bering." : rec ? 'Gapirib bo\'lgach, tugmani yana bosing' : p.left > 0 ? `Bosing va gapiring · bugun ${p.left} ta savol` : 'Bugungi savollar tugadi — ertaga davom etamiz'}
      </p>
      <audio
        ref={audioRef}
        onEnded={() => setPlaying(false)}
        onPause={() => setPlaying(false)}
        preload="none"
        hidden
      />
    </div>
  );
}
