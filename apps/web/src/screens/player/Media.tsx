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

/** Listening audiosi: imtihondagidek bir marta, pauzasiz. Holat — localStorage'da. */
export function AudioOnce({ url, keyId }: { url: string; keyId: string }) {
  const k = `marra.heard.${keyId}`;
  const [state, setState] = useState<'idle' | 'play' | 'done'>(() => {
    try {
      return localStorage.getItem(k) ? 'done' : 'idle';
    } catch {
      return 'idle';
    }
  });
  const [pos, setPos] = useState(0);
  const [dur, setDur] = useState(NaN);
  const ref = useRef<HTMLAudioElement>(null);
  const play = () => {
    haptic('tap');
    ref.current
      ?.play()
      .then(() => setState('play'))
      .catch(() => setState('idle'));
  };
  const ended = () => {
    setState('done');
    try {
      localStorage.setItem(k, '1');
    } catch {
      /* noop */
    }
  };
  const pct = state === 'done' ? 100 : dur ? Math.min(100, (pos / dur) * 100) : 0;
  return (
    <div className={`pl-audio ${state}`}>
      <audio ref={ref} src={url} onEnded={ended} preload="auto" onTimeUpdate={(e) => setPos(e.currentTarget.currentTime)} onLoadedMetadata={(e) => setDur(e.currentTarget.duration)} />
      <button className="pl-play" onClick={play} disabled={state !== 'idle'} aria-label={state === 'idle' ? 'Audioni tinglash' : state === 'play' ? 'Ijro etilmoqda' : 'Tinglandi'}>
        {state === 'idle' ? <span className="tri" aria-hidden /> : state === 'play' ? <span className="eq" aria-hidden><i /><i /><i /></span> : <span className="ok" aria-hidden />}
      </button>
      <div className="grow stack8" style={{ gap: 6, minWidth: 0 }}>
        <div className="between">
          <b>Audio</b>
          <span className="small mut tnum">{state === 'done' ? fmt(dur) : `${fmt(pos)} / ${fmt(dur)}`}</span>
        </div>
        <div className="pl-atrack"><i style={{ width: `${pct}%` }} /></div>
        <span className="small mut">{state === 'done' ? "Tinglandi — qayta ijro yo'q" : state === 'play' ? "Ijro etilmoqda · pauza yo'q" : 'Faqat bir marta tinglanadi — tayyor bo\'lganda bosing'}</span>
      </div>
    </div>
  );
}
