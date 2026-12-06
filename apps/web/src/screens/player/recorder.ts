/**
 * Ovoz yozish (Speaking): mikrofon, MediaRecorder, signal (chime) va yuklash.
 * Telegram WebView (iOS WKWebView, Android WebView, Desktop) farqlari shu yerda yig'ilgan.
 */
import { api } from '../../api';
import { tg } from '../../telegram';

export type MicProblem = 'denied' | 'nomic' | 'busy' | 'unsupported' | 'insecure' | 'other';

/** getUserMedia xatosi → tushunarli sabab. */
export function micProblem(e: unknown): MicProblem {
  const name = (e as { name?: string } | null)?.name ?? '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') return 'denied';
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError' || name === 'OverconstrainedError') return 'nomic';
  if (name === 'NotReadableError' || name === 'TrackStartError' || name === 'AbortError') return 'busy';
  if (name === 'SecurityError') return 'insecure';
  if (name === 'unsupported') return 'unsupported';
  return 'other';
}

export const recordingSupported = (): boolean =>
  typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof window !== 'undefined' && typeof window.MediaRecorder !== 'undefined';

/** Mikrofon oqimi. Qo'llab-quvvatlanmasa — `{ name: 'unsupported' }` bilan rad etiladi. */
export async function openMic(): Promise<MediaStream> {
  if (!recordingSupported()) throw Object.assign(new Error('unsupported'), { name: 'unsupported' });
  return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
}

export const micAlive = (s: MediaStream | null): s is MediaStream => !!s && s.getAudioTracks().some((t) => t.readyState === 'live');

export function closeMic(s: MediaStream | null): void {
  s?.getTracks().forEach((t) => t.stop());
}

/** Qurilma bo'yicha ruxsat berish yo'li (Telegram platformasi). */
export function micHelp(p: MicProblem): { title: string; steps: string[] } {
  const platform = tg()?.platform ?? '';
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const ios = platform === 'ios' || /iPhone|iPad|iPod/i.test(ua);
  const android = platform === 'android' || platform === 'android_x' || /Android/i.test(ua);
  if (p === 'unsupported')
    return {
      title: "Bu qurilmada ovoz yozib bo'lmaydi",
      steps: ios
        ? ["iOS va Telegram'ni eng so'nggi versiyaga yangilang (iOS 14.5 dan yuqori kerak).", "Yoki Speakingni kompyuterdagi Telegram yoki Chrome brauzerida yeching."]
        : ["Telegram'ni yangilang yoki Speakingni boshqa qurilmada (Chrome brauzerida) yeching."],
    };
  if (p === 'nomic') return { title: 'Mikrofon topilmadi', steps: ['Quloqchin yoki mikrofonni ulang va «Qayta urinish»ni bosing.'] };
  if (p === 'busy') return { title: 'Mikrofon band', steps: ["Mikrofonni ishlatayotgan boshqa ilovani (qo'ng'iroq, diktofon) yoping va «Qayta urinish»ni bosing."] };
  if (p === 'denied' || p === 'insecure') {
    if (ios)
      return {
        title: 'Mikrofonga ruxsat berilmagan',
        steps: ['iPhone Sozlamalar → Telegram → Mikrofon — yoqing.', "Telegram'ga qayting, testni qayta oching va «Qayta urinish»ni bosing."],
      };
    if (android)
      return {
        title: 'Mikrofonga ruxsat berilmagan',
        steps: ['Sozlamalar → Ilovalar → Telegram → Ruxsatlar → Mikrofon → «Ruxsat berish».', "Telegram'ga qayting va «Qayta urinish»ni bosing. So'ralganda «Ruxsat berish»ni tanlang."],
      };
    return {
      title: 'Mikrofonga ruxsat berilmagan',
      steps: ["Kompyuter: tizim sozlamalarida (Maxfiylik → Mikrofon) Telegram yoki brauzerga ruxsat bering.", "Brauzerda: manzil qatoridagi qulf belgisi → Mikrofon → «Ruxsat berish», so'ng «Qayta urinish»."],
    };
  }
  return { title: "Mikrofonni yoqib bo'lmadi", steps: ["«Qayta urinish»ni bosing. Bo'lmasa, Telegram'ni qayta oching."] };
}

const MIMES = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/aac'];
const pickMime = () => (typeof MediaRecorder.isTypeSupported === 'function' ? MIMES.find((m) => MediaRecorder.isTypeSupported(m)) ?? '' : '');

export interface Recording {
  /** To'xtatadi; yozuv tayyor bo'lganda blob va davomiylik. */
  stop: () => Promise<{ blob: Blob; seconds: number }>;
  /** Bekor qilish (natija kerak emas). */
  cancel: () => void;
  startedAt: number;
}

/** Yozishni boshlaydi (oqim yopilmaydi — keyingi savolda qayta ishlatiladi). */
export function startRecording(stream: MediaStream): Recording {
  const mime = pickMime();
  // ~48 kbit/s: 2 daqiqalik javob ≈ 0.7 MB (server chegarasi 3 MB)
  let r: MediaRecorder;
  try {
    r = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: 48_000 });
  } catch {
    r = new MediaRecorder(stream);
  }
  const chunks: Blob[] = [];
  r.ondataavailable = (e) => {
    if (e.data && e.data.size) chunks.push(e.data);
  };
  const startedAt = Date.now();
  let done: Promise<{ blob: Blob; seconds: number }> | null = null;
  r.start(1000);
  return {
    startedAt,
    stop: () => {
      if (done) return done;
      done = new Promise((resolve, reject) => {
        const finish = () => {
          const seconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
          const type = (r.mimeType || mime || 'audio/webm').split(';')[0];
          const blob = new Blob(chunks, { type });
          if (!blob.size) reject(new Error("Ovoz yozilmadi — mikrofon ishlamayapti"));
          else resolve({ blob, seconds });
        };
        if (r.state === 'inactive') return finish();
        r.onstop = finish;
        r.onerror = () => finish();
        try {
          r.requestData?.();
        } catch {
          /* noop */
        }
        r.stop();
      });
      return done;
    },
    cancel: () => {
      try {
        if (r.state !== 'inactive') r.stop();
      } catch {
        /* noop */
      }
    },
  };
}

function base64(blob: Blob): Promise<string> {
  return new Promise<string>((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(String(fr.result).replace(/^data:[^,]*,/, ''));
    fr.onerror = () => rej(fr.error);
    fr.readAsDataURL(blob);
  });
}

/** Javobni serverga yuklash (POST /attempts/:id/speaking/:questionId). */
export async function uploadSpeaking(attemptId: string, questionId: string, blob: Blob, seconds: number): Promise<{ mediaId: string }> {
  const data = await base64(blob);
  return api<{ mediaId: string }>(`/attempts/${attemptId}/speaking/${questionId}`, { body: { mime: blob.type.split(';')[0] || 'audio/webm', data, seconds: Math.min(900, Math.max(1, seconds)) } });
}

// ── Signal (imtihondagidek «ding») — AudioContext foydalanuvchi bosganidan keyin ochiladi ──

let ctx: AudioContext | null = null;
type ACtor = typeof AudioContext;
export function audioCtx(): AudioContext | null {
  try {
    if (!ctx) {
      const C = (window.AudioContext ?? (window as unknown as { webkitAudioContext?: ACtor }).webkitAudioContext) as ACtor | undefined;
      if (!C) return null;
      ctx = new C();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** Ikki ohangli qisqa signal. */
export function chime(): void {
  const c = audioCtx();
  if (!c) return;
  const t0 = c.currentTime + 0.02;
  [880, 1320].forEach((f, i) => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'sine';
    o.frequency.value = f;
    const s = t0 + i * 0.16;
    g.gain.setValueAtTime(0.0001, s);
    g.gain.exponentialRampToValueAtTime(0.28, s + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, s + 0.32);
    o.connect(g).connect(c.destination);
    o.start(s);
    o.stop(s + 0.34);
  });
}

/** Mikrofon darajasi (0..1) — analizator; `read()` har kadrda chaqiriladi. */
export function levelReader(stream: MediaStream): { read: () => number; close: () => void } | null {
  const c = audioCtx();
  if (!c) return null;
  try {
    const src = c.createMediaStreamSource(stream);
    const an = c.createAnalyser();
    an.fftSize = 512;
    src.connect(an);
    const buf = new Uint8Array(an.fftSize);
    return {
      read: () => {
        an.getByteTimeDomainData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) {
          const v = (buf[i] - 128) / 128;
          sum += v * v;
        }
        return Math.min(1, Math.sqrt(sum / buf.length) * 4);
      },
      close: () => {
        try {
          src.disconnect();
        } catch {
          /* noop */
        }
      },
    };
  } catch {
    return null;
  }
}
