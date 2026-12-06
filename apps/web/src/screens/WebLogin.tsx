import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ApiError, setWebToken, webLoginPoll, webLoginStart } from '../api';
import { LogoMark } from '../components/logo';
import { qrMatrix, qrPath } from '../components/qr';

/**
 * Brauzerda parolsiz kirish (server: routes/webAuth.ts, bot: bot/webLogin.ts).
 *  - Kompyuter: oyna — «Telegram'da tasdiqlash» (bot havolasi yangi oynada), telefon uchun QR kod, holat.
 *  - Telefon: bot havolasi shu oynada ochiladi (Telegram ilovasi); qaytganda (visibilitychange yoki sahifa
 *    qayta yuklansa — sessionStorage'dagi kutilayotgan kirish) holat so'rovi davom etadi.
 * Holat har 2 soniyada so'raladi: ok → token localStorage'ga, ilova ochiladi; expired / cancelled → «Qayta urinish».
 */

type Pending = { token: string; botUrl: string; expiresAt: string; next: string };
type Phase = { s: 'starting' } | { s: 'waiting'; p: Pending } | { s: 'expired' } | { s: 'cancelled' } | { s: 'error'; message: string } | { s: 'done' };

const PENDING_KEY = 'pp.login';
const POLL_MS = 2000;

const readPending = (): Pending | null => {
  try {
    const v = JSON.parse(sessionStorage.getItem(PENDING_KEY) ?? 'null') as Pending | null;
    return v && new Date(v.expiresAt).getTime() > Date.now() ? v : null;
  } catch {
    return null;
  }
};
const writePending = (p: Pending | null) => {
  try {
    if (p) sessionStorage.setItem(PENDING_KEY, JSON.stringify(p));
    else sessionStorage.removeItem(PENDING_KEY);
  } catch {
    /* noop */
  }
};

/** Telefon brauzeri: Telegram ilovasi shu qurilmada — havola to'g'ridan-to'g'ri ochiladi. */
export const isPhone = (): boolean => /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) && window.matchMedia('(pointer: coarse)').matches;

/** Sahifa qayta yuklanganda (telefonda Telegram'dan qaytish) kutilayotgan kirish bormi. */
export const hasPendingLogin = (): boolean => !!readPending();

/** `openBot` — oyna foydalanuvchi bosishi bilan ochildi: telefonda bot havolasi darhol ochiladi (chuqur havoladan kelganda — yo'q). */
export function WebLoginDialog({ next, onClose, openBot = false }: { next: string; onClose: () => void; openBot?: boolean }) {
  const nav = useNavigate();
  const [phase, setPhase] = useState<Phase>(() => {
    const p = readPending();
    return p ? { s: 'waiting', p } : { s: 'starting' };
  });
  const [left, setLeft] = useState(0);
  const phone = useMemo(isPhone, []);
  const card = useRef<HTMLDivElement>(null);
  const prevFocus = useRef<Element | null>(null);

  const begin = useCallback(async (go: boolean) => {
    setPhase({ s: 'starting' });
    try {
      const r = await webLoginStart();
      const p: Pending = { ...r, next };
      writePending(p);
      setPhase({ s: 'waiting', p });
      if (phone && go) window.location.href = r.botUrl;
    } catch (e) {
      const msg = e instanceof ApiError && e.status === 429 ? "Juda ko'p urinish. Bir necha daqiqadan so'ng qayta urinib ko'ring." : e instanceof ApiError ? e.message : "Aloqa xatosi. Internetni tekshirib, qayta urinib ko'ring.";
      setPhase({ s: 'error', message: msg });
    }
  }, [next, phone]);

  // birinchi ochilish: yangi so'rov (kutilayotgani bo'lmasa)
  const started = useRef(false);
  useEffect(() => {
    // bir marta (StrictMode effektni ikki marta ishga tushiradi — ikkinchi kirish so'rovi kerak emas)
    if (started.current) return;
    started.current = true;
    if (phase.s === 'starting') void begin(openBot);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // holat so'rovi
  const waiting = phase.s === 'waiting' ? phase.p : null;
  useEffect(() => {
    if (!waiting) return;
    let stop = false;
    let timer: number | undefined;
    let ctrl: AbortController | null = null;
    const exp = new Date(waiting.expiresAt).getTime();
    const tick = async () => {
      if (stop) return;
      window.clearTimeout(timer);
      setLeft(Math.max(0, Math.round((exp - Date.now()) / 1000)));
      try {
        ctrl?.abort();
        ctrl = new AbortController();
        const r = await webLoginPoll(waiting.token, ctrl.signal);
        if (stop) return;
        if (r.status === 'ok') {
          stop = true;
          writePending(null);
          setPhase({ s: 'done' });
          // bir render ichida: token (App → ilova) va kerakli sahifa
          setWebToken(r.token);
          nav(waiting.next || '/', { replace: true });
          return;
        }
        if (r.status === 'expired' || r.status === 'cancelled') {
          stop = true;
          writePending(null);
          setPhase({ s: r.status });
          return;
        }
      } catch (e) {
        if ((e as Error).name === 'AbortError') return;
        /* tarmoq yoki 429 — keyingi urinishda */
      }
      if (Date.now() > exp + 5000) {
        writePending(null);
        setPhase({ s: 'expired' });
        return;
      }
      timer = window.setTimeout(tick, POLL_MS);
    };
    void tick();
    // Telegram'dan qaytganda darhol tekshirish
    const onVis = () => document.visibilityState === 'visible' && void tick();
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('focus', onVis);
    const clock = window.setInterval(() => setLeft(Math.max(0, Math.round((exp - Date.now()) / 1000))), 1000);
    return () => {
      stop = true;
      ctrl?.abort();
      window.clearTimeout(timer);
      window.clearInterval(clock);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('focus', onVis);
    };
  }, [waiting, nav]);

  const close = useCallback(() => {
    writePending(null);
    onClose();
  }, [onClose]);

  // Esc, fokus oyna ichida, orqa fon aylanmaydi
  useEffect(() => {
    prevFocus.current = document.activeElement;
    card.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab' && card.current) {
        const f = card.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      html.style.overflow = prev;
      (prevFocus.current as HTMLElement | null)?.focus?.();
    };
  }, [close]);

  const qr = useMemo(() => (waiting ? qrPath(qrMatrix(waiting.botUrl)) : null), [waiting]);
  const mmss = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;

  return (
    <div className="lp-modal" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className={`lp-dialog${qr && !phone ? ' has-qr' : ''}`} role="dialog" aria-modal="true" aria-labelledby="lp-login-t" tabIndex={-1} ref={card}>
        <button type="button" className="lp-x" onClick={close} aria-label="Yopish">
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
        </button>
        <div className="lp-dlg-main">
          <LogoMark size={44} />
          <h2 id="lp-login-t">Telegram orqali kirish</h2>
          <p className="lp-dlg-sub">Parol kerak emas. Botda «Tasdiqlash»ni bosing — sayt o'zi kiradi.</p>

          {phase.s === 'starting' && <div className="lp-status"><i className="lp-spin" aria-hidden="true" />Havola tayyorlanmoqda…</div>}

          {waiting && (
            <>
              <ol className="lp-dlg-steps">
                <li><b>1</b>Telegram'da @{botOf(waiting.botUrl)} ochiladi</li>
                <li><b>2</b>Qurilma sizniki ekanini tekshiring</li>
                <li><b>3</b>«Tasdiqlash»ni bosing</li>
              </ol>
              <a className="lp-btn ink lp-btn-big" href={waiting.botUrl} target="_blank" rel="noopener noreferrer">
                <TgIcon />
                Telegram'da tasdiqlash
              </a>
              <div className="lp-status" role="status" aria-live="polite">
                <i className="lp-pulse" aria-hidden="true" />
                <span>Telegram'da tasdiqlashingizni kutyapmiz…</span>
                <span className="lp-left">{mmss}</span>
              </div>
            </>
          )}

          {(phase.s === 'expired' || phase.s === 'cancelled' || phase.s === 'error') && (
            <>
              <div className="lp-status bad" role="alert">
                {phase.s === 'expired' ? 'Havola muddati tugadi (5 daqiqa).' : phase.s === 'cancelled' ? 'Kirish botda bekor qilindi.' : phase.message}
              </div>
              <button type="button" className="lp-btn ink lp-btn-big" onClick={() => void begin(true)}>Qayta urinish</button>
            </>
          )}
          {phase.s === 'done' && <div className="lp-status ok" role="status">Kirildi. Ilova ochilmoqda…</div>}
          <p className="lp-dlg-note">Faqat o'zingiz ochgan sahifada tasdiqlang. Hech kimga kirish havolasini yubormang.</p>
        </div>
        {qr && !phone && (
          <div className="lp-qr">
            <svg viewBox={`0 0 ${qr.size} ${qr.size}`} width="196" height="196" role="img" aria-label="Telegram bot havolasi QR kodi" shapeRendering="crispEdges">
              <rect width={qr.size} height={qr.size} fill="#fff" />
              <path d={qr.d} fill="#111" />
            </svg>
            <span>Telefonda kirasizmi? Kamerada skanerlang</span>
          </div>
        )}
      </div>
    </div>
  );
}

const botOf = (url: string) => /t\.me\/([A-Za-z0-9_]+)/.exec(url)?.[1] ?? 'bot';

export function TgIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true" style={{ flex: 'none' }}>
      <path d="M21.5 3.5 2.5 11l7 2.5 2.5 7 3.5-5 6-12z" />
      <path d="M9.5 13.5 21.5 3.5" />
    </svg>
  );
}
