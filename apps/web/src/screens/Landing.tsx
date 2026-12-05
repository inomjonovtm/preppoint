import { useEffect, useState } from 'react';
import type { AppConfig } from '@marra/shared';
import { getConfig } from '../api';

/**
 * Marra faqat Telegram Mini App sifatida ishlaydi (telefon va kompyuterdagi Telegram). Oddiy brauzerda —
 * faqat «Telegramda ochish» ekrani; ochiq landing sahifa yo'q.
 */
export function Landing() {
  const [cfg, setCfg] = useState<AppConfig | null>(null);
  useEffect(() => {
    getConfig().then(setCfg).catch(() => setCfg(null));
  }, []);
  // Mini App qisqa nomi BotFather'da ro'yxatdan o'tmagan bo'lsa — botning o'ziga (u «Ochish» tugmasini beradi)
  const app = cfg?.botUsername ? (cfg.miniAppShortName ? `https://t.me/${cfg.botUsername}/${cfg.miniAppShortName}` : `https://t.me/${cfg.botUsername}`) : null;
  return (
    <div className="screen no-tab" style={{ justifyContent: 'center', minHeight: '100vh' }}>
      <div className="card stack" style={{ padding: 28 }}>
        <div className="title" style={{ fontSize: 30 }}>marra<span style={{ color: 'var(--sat)' }}>.</span></div>
        <p className="mut" style={{ margin: 0, fontSize: 16, lineHeight: 1.5 }}>Marra Telegram ichida ishlaydi — telefonda ham, kompyuterdagi Telegram'da ham.</p>
        {app && <a className="btn btn-primary btn-block" href={app}>Telegramda ochish</a>}
        <div className="row small" style={{ gap: 16 }}>
          <a href="/legal/offer">Ommaviy oferta</a>
          <a href="/legal/privacy">Maxfiylik siyosati</a>
        </div>
      </div>
    </div>
  );
}
