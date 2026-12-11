import { useEffect, useRef, useState } from 'react';
import './nur.css';

/**
 * Ustoz Nur — «Nuqta»: logodagi sariq nuqta jonlangan (2026-12 tanlovi; minimal yuz — bitta shakl, ikki ko'z, og'iz).
 * `Nur` — statik belgi (landing, Bosh sahifa kartasi, chat sarlavhasi); sariq fonda `onLime` — to'qroq sariq.
 * `NurFace` — jonli: holat (jim, tinglayapti, o'ylayapti, gapirmoqda) va gapirganda og'iz ochilishi `level`
 * (0..1, ovoz balandligi — useAudioLevel) bilan. Harakat faqat transform/opacity; reduced-motion — o'chadi (nur.css).
 */
export function Nur({ size = 64, onLime = false }: { size?: number; onLime?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" aria-hidden className="us-nur">
      <circle cx="100" cy="104" r="80" fill={onLime ? 'var(--pencil-d)' : 'var(--pencil)'} />
      <rect x="66" y="76" width="20" height="36" rx="10" fill="#1C1D21" />
      <rect x="114" y="76" width="20" height="36" rx="10" fill="#1C1D21" />
      <path d="M88 132 q12 10 24 0" stroke="#1C1D21" strokeWidth="7" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export type NurMode = 'idle' | 'listen' | 'think' | 'talk';

/**
 * Jonli Nuqta. `level` berilsa (0..1) — og'iz shu balandlikka ochiladi (haqiqiy ovozga mos); berilmasa va `talk` —
 * CSS bilan «gapirayotgandek» harakat (masalan, ovozsiz rejimda javob yozilayotganda).
 */
export function NurFace({ mode, level, size = 240 }: { mode: NurMode; level?: number | null; size?: number }) {
  const talking = mode === 'talk';
  const live = talking && typeof level === 'number';
  const open = live ? Math.max(0, Math.min(1, level as number)) : 0;
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" role="img" aria-label="Ustoz Nur" className={`nf nf-${mode}`}>
      {mode === 'listen' && <circle className="nf-ring" cx="100" cy="104" r="80" fill="var(--pencil)" />}
      <g className={live ? 'nf-body nf-live' : 'nf-body'} style={live ? { transform: `scale(${1 + open * 0.05}, ${1 - open * 0.05})` } : undefined}>
        <circle cx="100" cy="104" r="80" fill="var(--pencil)" />
        <g className="nf-eyes">
          <rect className="nf-eye" x="66" y="76" width="20" height="36" rx="10" fill="#1C1D21" />
          <rect className="nf-eye" x="114" y="76" width="20" height="36" rx="10" fill="#1C1D21" />
        </g>
        {talking ? (
          live ? (
            <ellipse cx="100" cy="136" rx={10 + open * 6} ry={3 + open * 12} fill="#1C1D21" />
          ) : (
            <ellipse className="nf-mouth" cx="100" cy="136" rx="13" ry="10" fill="#1C1D21" />
          )
        ) : (
          <path d="M88 132 q12 10 24 0" stroke="#1C1D21" strokeWidth="7" fill="none" strokeLinecap="round" />
        )}
      </g>
    </svg>
  );
}

/**
 * Audio elementining ovoz balandligi (0..1), ~30 kadr/s — Nuqta og'zi uchun. WebAudio ishlamasa (eski WebView) —
 * null: NurFace CSS harakatiga o'tadi. Bitta AudioContext qayta ishlatiladi (iOS cheklovi); element bir marta ulanadi.
 */
let sharedCtx: AudioContext | null = null;
const wired = new WeakMap<HTMLAudioElement, AnalyserNode>();

/** Foydalanuvchi bosgan paytda chaqiring (iOS: AudioContext faqat tegishdan keyin ishga tushadi). */
export function unlockAudio(): void {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    sharedCtx = sharedCtx ?? new Ctx();
    void sharedCtx.resume();
  } catch {
    /* WebAudio yo'q — CSS harakati yetarli */
  }
}

export function useAudioLevel(audio: HTMLAudioElement | null, active: boolean): number | null {
  const [level, setLevel] = useState<number | null>(null);
  const raf = useRef(0);
  useEffect(() => {
    if (!audio || !active) {
      setLevel(null);
      return;
    }
    let analyser = wired.get(audio) ?? null;
    try {
      if (!analyser) {
        unlockAudio();
        if (!sharedCtx) return;
        const src = sharedCtx.createMediaElementSource(audio);
        analyser = sharedCtx.createAnalyser();
        analyser.fftSize = 512;
        src.connect(analyser);
        analyser.connect(sharedCtx.destination);
        wired.set(audio, analyser);
      }
      void sharedCtx?.resume();
    } catch {
      return;
    }
    const a = analyser;
    const buf = new Uint8Array(a.fftSize);
    let last = 0;
    const tick = (now: number) => {
      if (now - last > 33) {
        last = now;
        a.getByteTimeDomainData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) {
          const v = (buf[i] - 128) / 128;
          sum += v * v;
        }
        // RMS → 0..1 (nutq odatda 0.02–0.3); yumshoq siqish
        setLevel(Math.min(1, Math.sqrt(sum / buf.length) * 4));
      }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [audio, active]);
  return level;
}
