/**
 * AI Speaking: ovoz dvigateli — bitta AudioContext (imtihonchi ovozi, signal, mikrofon darajasi) va MediaRecorder.
 *  - Telegram WebView (ayniqsa iOS) foydalanuvchi bosmasdan ovoz chalmaydi: `unlockAudio()` tugma bosilganda
 *    chaqiriladi, keyin barcha ovozlar WebAudio orqali avtomatik chalinadi.
 *  - Mikrofon faqat yozish paytida ochiq (iOS'da mikrofon ochiq bo'lsa ovoz quloq dinamigiga o'tib qoladi).
 */

type Ctor = typeof AudioContext;
let ctx: AudioContext | null = null;

/** Tugma bosilganda (foydalanuvchi harakati ichida) chaqiring. */
export function unlockAudio(): void {
  try {
    if (!ctx) {
      const C: Ctor | undefined = window.AudioContext ?? (window as unknown as { webkitAudioContext?: Ctor }).webkitAudioContext;
      if (!C) return;
      ctx = new C();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    // iOS: bo'sh bufer chalinmaguncha kontekst to'liq ochilmaydi
    const b = ctx.createBuffer(1, 1, 22050);
    const s = ctx.createBufferSource();
    s.buffer = b;
    s.connect(ctx.destination);
    s.start(0);
  } catch {
    /* ovozsiz ham imtihon davom etadi (matn ko'rinadi) */
  }
}
export const audioReady = (): boolean => !!ctx && ctx.state === 'running';

const clips = new Map<string, Promise<AudioBuffer>>();
export function loadClip(url: string): Promise<AudioBuffer> {
  const c = ctx;
  if (!c) return Promise.reject(new Error('no audio'));
  let p = clips.get(url);
  if (!p) {
    p = fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`audio ${r.status}`);
        return r.arrayBuffer();
      })
      .then((buf) => new Promise<AudioBuffer>((res, rej) => c.decodeAudioData(buf, res, rej)));
    p.catch(() => clips.delete(url));
    clips.set(url, p);
  }
  return p;
}

/** Chaladi; qaytaradi — to'xtatish funksiyasi (onEnd chaqirilmaydi). */
export function playClip(buf: AudioBuffer, onEnd: () => void): () => void {
  if (!ctx) {
    onEnd();
    return () => undefined;
  }
  const s = ctx.createBufferSource();
  s.buffer = buf;
  s.connect(ctx.destination);
  let live = true;
  s.onended = () => {
    if (live) {
      live = false;
      onEnd();
    }
  };
  s.start();
  return () => {
    live = false;
    try {
      s.stop();
    } catch {
      /* allaqachon to'xtagan */
    }
  };
}

/** Javob boshlanishi signali (ikki ohang, ~0.4 s). */
export function chime(): void {
  if (!ctx) return;
  try {
    const t = ctx.currentTime;
    for (const [f, at] of [[880, 0], [1318.5, 0.16]] as const) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t + at);
      g.gain.exponentialRampToValueAtTime(0.25, t + at + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + at + 0.28);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t + at);
      o.stop(t + at + 0.3);
    }
  } catch {
    /* signalsiz ham bo'ladi */
  }
}

export type MicProblem = 'denied' | 'unsupported' | 'nodevice' | 'other';
export class MicError extends Error {
  constructor(public kind: MicProblem) {
    super(kind);
  }
}

export async function openMic(): Promise<MediaStream> {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') throw new MicError('unsupported');
  try {
    return await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  } catch (e) {
    const n = (e as { name?: string } | null)?.name ?? '';
    throw new MicError(n === 'NotAllowedError' || n === 'SecurityError' || n === 'PermissionDeniedError' ? 'denied' : n === 'NotFoundError' || n === 'OverconstrainedError' || n === 'NotReadableError' ? 'nodevice' : 'other');
  }
}
export function closeMic(s: MediaStream | null): void {
  s?.getTracks().forEach((t) => t.stop());
}

/** Mikrofon darajasi (0..1) har kadrda; qaytaradi — to'xtatish. */
export function meter(stream: MediaStream, onLevel: (v: number) => void): () => void {
  if (!ctx) return () => undefined;
  try {
    const src = ctx.createMediaStreamSource(stream);
    const an = ctx.createAnalyser();
    an.fftSize = 1024;
    src.connect(an);
    const data = new Uint8Array(an.fftSize);
    let raf = 0;
    const tick = () => {
      an.getByteTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) {
        const v = (data[i] - 128) / 128;
        sum += v * v;
      }
      onLevel(Math.min(1, Math.sqrt(sum / data.length) * 5));
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => {
      cancelAnimationFrame(raf);
      try {
        src.disconnect();
      } catch {
        /* noop */
      }
    };
  } catch {
    return () => undefined;
  }
}

export interface Recording {
  blob: Blob;
  mime: string;
  seconds: number;
}
const MIMES = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4', 'audio/webm'];

export function record(stream: MediaStream): { stop: () => Promise<Recording> } {
  const supported = (m: string) => {
    try {
      return MediaRecorder.isTypeSupported(m);
    } catch {
      return false;
    }
  };
  const mime = MIMES.filter(supported)[0] ?? '';
  let r: MediaRecorder;
  try {
    r = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 48000 } : { audioBitsPerSecond: 48000 });
  } catch {
    r = new MediaRecorder(stream);
  }
  const chunks: Blob[] = [];
  r.ondataavailable = (e) => {
    if (e.data && e.data.size) chunks.push(e.data);
  };
  const started = Date.now();
  r.start(1000);
  return {
    stop: () =>
      new Promise<Recording>((res) => {
        const done = () => {
          const type = (r.mimeType || mime || 'audio/webm').split(';')[0];
          res({ blob: new Blob(chunks, { type }), mime: type, seconds: Math.round((Date.now() - started) / 100) / 10 });
        };
        if (r.state === 'inactive') return done();
        r.onstop = done;
        r.stop();
      }),
  };
}

export function blobToBase64(b: Blob): Promise<string> {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(String(fr.result).replace(/^data:[^,]*,/, ''));
    fr.onerror = () => rej(fr.error);
    fr.readAsDataURL(b);
  });
}

export const MIC_HELP: Record<MicProblem, { title: string; text: string }> = {
  denied: {
    title: 'Mikrofonga ruxsat berilmagan',
    text: "Telegram'ga mikrofon ruxsatini bering. iPhone: Sozlamalar → Telegram → Mikrofon. Android: Sozlamalar → Ilovalar → Telegram → Ruxsatlar → Mikrofon. Kompyuter: brauzer yoki Telegram Desktop sozlamalarida mikrofonni yoqing. So'ng ilovani yopib, qayta oching.",
  },
  unsupported: {
    title: 'Bu qurilmada ovoz yozib bo\'lmaydi',
    text: "Telegram'ni so'nggi versiyaga yangilang yoki imtihonni kompyuterdagi Telegram Desktop orqali oching.",
  },
  nodevice: {
    title: 'Mikrofon topilmadi',
    text: "Mikrofon ulanganini va boshqa ilova (qo'ng'iroq, diktofon) uni band qilmaganini tekshiring.",
  },
  other: {
    title: 'Mikrofon ishga tushmadi',
    text: "Ilovani yopib, qayta oching. Muammo qolsa — Telegram'ni yangilang.",
  },
};
