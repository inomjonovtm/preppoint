import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { haptic } from '../../telegram';

/**
 * Rasmni to'liq ekranda ko'rish: ikki barmoq bilan kattalashtirish, ikki marta bosish, g'ildirak,
 * kattalashganda sudrash. Esc / «Yopish» / Telegram «Orqaga» bilan yopiladi.
 */
type T = { s: number; x: number; y: number };
const MAX = 5;

export function ImageZoom({ src, alt, onClose }: { src: string; alt?: string; onClose: () => void }) {
  const [t, setT] = useState<T>({ s: 1, x: 0, y: 0 });
  const tRef = useRef(t);
  tRef.current = t;
  const stage = useRef<HTMLDivElement>(null);
  const ptrs = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ d: number; s: number; mx: number; my: number; x: number; y: number } | null>(null);
  const lastTap = useRef<{ t: number; x: number; y: number } | null>(null);
  const moved = useRef(false);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, [onClose]);

  const rel = (cx: number, cy: number) => {
    const r = stage.current!.getBoundingClientRect();
    return { x: cx - (r.left + r.width / 2), y: cy - (r.top + r.height / 2) };
  };
  const zoomAt = (px: number, py: number, s2: number) => {
    const c = tRef.current;
    const s = Math.min(MAX, Math.max(1, s2));
    if (s === 1) return setT({ s: 1, x: 0, y: 0 });
    const k = s / c.s;
    setT({ s, x: px - (px - c.x) * k, y: py - (py - c.y) * k });
  };

  const down = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moved.current = false;
    if (ptrs.current.size === 2) {
      const [a, b] = [...ptrs.current.values()];
      const m = rel((a.x + b.x) / 2, (a.y + b.y) / 2);
      pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y), s: tRef.current.s, mx: m.x, my: m.y, x: tRef.current.x, y: tRef.current.y };
    }
  };
  const move = (e: React.PointerEvent) => {
    const p = ptrs.current.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (Math.abs(dx) + Math.abs(dy) > 3) moved.current = true;
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.current.size === 2 && pinch.current) {
      const [a, b] = [...ptrs.current.values()];
      const pc = pinch.current;
      const s = Math.min(MAX, Math.max(1, (pc.s * Math.hypot(a.x - b.x, a.y - b.y)) / pc.d));
      const m = rel((a.x + b.x) / 2, (a.y + b.y) / 2);
      const k = s / pc.s;
      setT(s === 1 ? { s: 1, x: 0, y: 0 } : { s, x: m.x - (pc.mx - pc.x) * k, y: m.y - (pc.my - pc.y) * k });
    } else if (ptrs.current.size === 1 && tRef.current.s > 1) {
      setT((c) => ({ ...c, x: c.x + dx, y: c.y + dy }));
    }
  };
  const up = (e: React.PointerEvent) => {
    const was = ptrs.current.size;
    ptrs.current.delete(e.pointerId);
    if (ptrs.current.size < 2) pinch.current = null;
    if (was !== 1 || moved.current) return;
    // ikki marta bosish: 1x ↔ 2.5x shu nuqta atrofida
    const now = Date.now();
    const lt = lastTap.current;
    if (lt && now - lt.t < 320 && Math.hypot(e.clientX - lt.x, e.clientY - lt.y) < 30) {
      lastTap.current = null;
      const p = rel(e.clientX, e.clientY);
      if (tRef.current.s > 1) setT({ s: 1, x: 0, y: 0 });
      else zoomAt(p.x, p.y, 2.5);
      haptic('select');
    } else lastTap.current = { t: now, x: e.clientX, y: e.clientY };
  };
  const wheel = (e: React.WheelEvent) => {
    const p = rel(e.clientX, e.clientY);
    zoomAt(p.x, p.y, tRef.current.s * Math.exp(-e.deltaY * 0.0022));
  };

  return createPortal(
    <div className="iz" role="dialog" aria-modal="true" aria-label="Rasm">
      <div ref={stage} className="iz-stage" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onWheel={wheel}>
        <img src={src} alt={alt ?? ''} draggable={false} style={{ transform: `translate(${t.x}px, ${t.y}px) scale(${t.s})` }} />
      </div>
      <div className="iz-bar">
        <span className="iz-hint">{t.s > 1 ? `${Math.round(t.s * 100)}%` : 'Ikki marta bosing yoki ikki barmoq bilan kattalashtiring'}</span>
        {t.s > 1 && <button className="btn btn-sm iz-btn" onClick={() => setT({ s: 1, x: 0, y: 0 })}>Asl o'lcham</button>}
        <button className="btn btn-sm iz-btn iz-close" onClick={onClose} autoFocus>Yopish</button>
      </div>
    </div>,
    document.body,
  );
}

const fmt = (s: number) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '–:––');

/**
 * Listening audiosi: imtihondagidek pauzasiz, `plays` marta (IELTS 1, CEFR 2). Ikkinchi ijro birinchisidan keyin
 * qisqa oraliq bilan o'zi boshlanadi. Holat — localStorage'da (tinglangan ijrolar soni).
 * `hidden` — ko'rinmaydi, lekin ijro to'xtamaydi (ketma-ket testda boshqa qism savollariga o'tilganda).
 */
export function AudioOnce({ url, keyId, plays = 1, hidden, locked, onPlaying }: { url: string; keyId: string; plays?: number; hidden?: boolean; locked?: boolean; onPlaying?: (on: boolean) => void }) {
  const total = Math.max(1, Math.min(5, Math.round(plays) || 1));
  const k = `marra.heard.${keyId}`;
  const kn = `marra.heardn.${keyId}`;
  const [heard, setHeard] = useState<number>(() => {
    try {
      if (localStorage.getItem(k)) return total;
      return Math.min(total, Number(localStorage.getItem(kn)) || 0);
    } catch {
      return 0;
    }
  });
  const [state, setState] = useState<'idle' | 'play' | 'gap' | 'done'>(() => (heard >= total ? 'done' : 'idle'));
  const [gap, setGap] = useState(0);
  const [pos, setPos] = useState(0);
  const [dur, setDur] = useState(NaN);
  const ref = useRef<HTMLAudioElement>(null);
  const cb = useRef(onPlaying);
  cb.current = onPlaying;
  useEffect(() => {
    cb.current?.(state === 'play' || state === 'gap');
  }, [state]);
  useEffect(() => () => cb.current?.(false), []);
  const play = (tap = true) => {
    if (tap) haptic('tap');
    const el = ref.current;
    if (!el) return;
    el.currentTime = 0;
    el.play()
      .then(() => setState('play'))
      .catch(() => setState('idle'));
  };
  const ended = () => {
    const n = heard + 1;
    setHeard(n);
    setPos(0);
    try {
      if (n >= total) localStorage.setItem(k, '1');
      else localStorage.setItem(kn, String(n));
    } catch {
      /* noop */
    }
    if (n >= total) return setState('done');
    setGap(5);
    setState('gap');
  };
  // ikkinchi ijrodan oldin 5 soniya; brauzer o'zi boshlashga ruxsat bermasa — tugma
  useEffect(() => {
    if (state !== 'gap') return;
    if (gap <= 0) return play(false);
    const t = setTimeout(() => setGap((g) => g - 1), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, gap]);
  const pct = state === 'done' ? 100 : dur ? Math.min(100, (pos / dur) * 100) : 0;
  const multi = total > 1;
  const nth = Math.min(total, heard + 1);
  const note =
    state === 'done'
      ? multi
        ? `${total} marta tinglandi — qayta ijro yo'q`
        : "Tinglandi — qayta ijro yo'q"
      : state === 'play'
        ? multi
          ? `${nth}-marta ijro etilmoqda · pauza yo'q`
          : "Ijro etilmoqda · pauza yo'q"
        : state === 'gap'
          ? `${nth}-marta ${gap} soniyadan so'ng boshlanadi`
          : multi
            ? heard
              ? `${heard}-marta tinglandi · yana ${total - heard} marta — bosing`
              : `Audio ${total} marta eshittiriladi — tayyor bo'lganda bosing`
            : "Faqat bir marta tinglanadi — tayyor bo'lganda bosing";
  const busy = state === 'play' || state === 'gap';
  return (
    <div className={`pl-audio ${state === 'gap' ? 'play' : state}`} hidden={hidden}>
      <audio ref={ref} src={url} onEnded={ended} preload="auto" onTimeUpdate={(e) => setPos(e.currentTarget.currentTime)} onLoadedMetadata={(e) => setDur(e.currentTarget.duration)} />
      <button className="pl-play" onClick={() => play()} disabled={state !== 'idle' || locked} aria-label={state === 'idle' ? 'Audioni tinglash' : busy ? 'Ijro etilmoqda' : 'Tinglandi'}>
        {state === 'idle' ? <span className="tri" aria-hidden /> : busy ? <span className="eq" aria-hidden><i /><i /><i /></span> : <span className="ok" aria-hidden />}
      </button>
      <div className="grow stack8" style={{ gap: 6, minWidth: 0 }}>
        <div className="between">
          <b>Audio{multi ? <span className="pl-aplays tnum"> · {Math.min(heard + (state === 'play' ? 1 : 0), total)} / {total}</span> : null}</b>
          <span className="small mut tnum">{state === 'done' ? fmt(dur) : `${fmt(pos)} / ${fmt(dur)}`}</span>
        </div>
        <div className="pl-atrack"><i style={{ width: `${pct}%` }} /></div>
        <span className="small mut">{locked && state === 'idle' ? 'Boshqa qism audiosi ijro etilmoqda' : note}</span>
      </div>
    </div>
  );
}
