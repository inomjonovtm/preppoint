import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { AppConfig } from '@marra/shared';
import { getConfig } from '../api';
import { fmtUzs } from '../components/ui';
import './landing.css';

/** Brauzerdan kirganlar uchun ochiq sahifa (docs/DESIGN_SPEC.md → «Veb sahifa tuzilishi»). */
export function Landing() {
  const [cfg, setCfg] = useState<AppConfig | null>(null);
  useEffect(() => {
    document.documentElement.dataset.exam = 'sat';
    getConfig().then(setCfg).catch(() => setCfg(null));
  }, []);
  const bot = cfg?.botUsername ? `https://t.me/${cfg.botUsername}` : '#';
  const app = cfg?.botUsername ? `https://t.me/${cfg.botUsername}/${cfg.miniAppShortName || 'app'}` : '#';
  const m = cfg?.plansUzs?.pro.monthly;
  const y = cfg?.plansUzs?.pro.yearly;
  return (
    <div className="lp">
      <nav className="lp-nav">
        <a href="/" className="lp-logo">marra<span>.</span></a>
        <div className="lp-links">
          <a href="#kurslar">Kurslar</a>
          <a href="#mock">Mock testlar</a>
          <a href="#narxlar">Narxlar</a>
        </div>
        <a className="btn btn-ink" href={bot}>Kirish</a>
      </nav>

      <section className="lp-hero">
        <div className="lp-left">
          <h1>Imtihonga reja bilan tayyorlan.</h1>
          <p>Darajangni aniqlaymiz, kunlik reja tuzamiz, mock testlar bilan natijani o'lchaymiz.</p>
          <div className="lp-cta">
            <a className="btn btn-primary" href={app}>Daraja testini boshlash</a>
            <a className="btn btn-outline" href={bot}>Telegramda ochish</a>
          </div>
        </div>
        <div className="lp-bento">
          <div className="b-sat">
            <div><div className="b-t">SAT</div><div className="b-s">Math · Reading &amp; Writing</div></div>
            <span className="b-pill">1600 gacha</span>
          </div>
          <div className="b-ielts"><div className="b-t" style={{ fontSize: 34 }}>IELTS</div><div className="b-s">Listening, Reading, Writing, Speaking</div></div>
          <div className="b-milliy"><div className="b-t" style={{ fontSize: 30 }}>Milliy sertifikat</div><div className="b-s">Matematika, ona tili, tarix va boshqalar</div></div>
        </div>
      </section>

      <section className="lp-today">
        <h3>Bugungi reja</h3>
        <div className="lp-task"><span className="lp-dot" style={{ background: 'var(--sat)' }} /><div><b>Algebra: tenglamalar</b><small>20 daqiqa</small></div></div>
        <div className="lp-task"><span className="lp-dot" style={{ background: 'var(--ielts)' }} /><div><b>Reading: True / False</b><small>15 daqiqa</small></div></div>
        <div className="lp-task"><span className="lp-dot" style={{ background: 'var(--milliy)' }} /><div><b>Ona tili: imlo</b><small>10 daqiqa</small></div></div>
      </section>

      <section id="kurslar" className="lp-sec">
        <h2>Kurslar</h2>
        <div className="lp-grid3">
          <div className="lp-card"><span className="lp-dot" style={{ background: 'var(--sat)' }} /><h3>SAT</h3><p>Math va Reading &amp; Writing bo'limlari, haqiqiy formatdagi modullar va 400–1600 shkalasida ball.</p></div>
          <div className="lp-card"><span className="lp-dot" style={{ background: 'var(--ielts-d)' }} /><h3>IELTS</h3><p>Academic va General. Listening va Reading avtomatik tekshiriladi, Writing va Speaking — AI bahosi bilan.</p></div>
          <div className="lp-card"><span className="lp-dot" style={{ background: 'var(--milliy)' }} /><h3>Milliy sertifikat</h3><p>Matematika, ona tili va adabiyot, tarix, ingliz tili va boshqa fanlar — A+ dan C gacha darajalar bilan.</p></div>
        </div>
      </section>

      <section id="mock" className="lp-sec">
        <h2>Mock testlar</h2>
        <div className="lp-grid3">
          <div className="lp-card"><div className="lp-n">1</div><h3>Daraja testi</h3><p>25–30 daqiqada qayerdan boshlashingizni aniqlaymiz.</p></div>
          <div className="lp-card"><div className="lp-n">2</div><h3>Kunlik reja</h3><p>Imtihon sanangizgacha har kuni 20–90 daqiqalik vazifalar, eslatma botda.</p></div>
          <div className="lp-card"><div className="lp-n">3</div><h3>Mock va tahlil</h3><p>To'liq mocklar imtihonga yaqinlashgan sari tez-tez — zaif mavzularga qarab reja moslashadi.</p></div>
        </div>
      </section>

      <section id="narxlar" className="lp-sec">
        <h2>Narxlar</h2>
        <div className="lp-grid2">
          <div className="lp-card">
            <h3>Tekin</h3>
            <div className="lp-price">0 so'm</div>
            <p>Daraja testi, rejaning birinchi haftasi, oyiga {cfg?.free.mocksPerMonth ?? 1} ta to'liq mock.</p>
          </div>
          <div className="lp-card lp-pro">
            <h3>Pro</h3>
            <div className="lp-price">{m ? `${fmtUzs(m)} / oy` : '—'}</div>
            <p>{y ? `yoki ${fmtUzs(y)} / yil. ` : ''}Imtihon sanasigacha to'liq reja, cheksiz mock, izohlar, IELTS Writing va Speaking uchun AI bahosi.</p>
            <a className="btn btn-lime" href={app}>Boshlash</a>
          </div>
        </div>
        {cfg?.payMethods?.length ? <p className="lp-note">To'lov: {cfg.payMethods.map((p) => ({ payme: 'Payme', click: 'Click', uzum: 'Uzum Bank', stars: 'Telegram Stars' })[p]).join(', ')}.</p> : null}
      </section>

      <footer className="lp-foot">
        <span>© {new Date().getFullYear()} Marra</span>
        <Link to="/legal/offer">Ommaviy oferta</Link>
        <Link to="/legal/privacy">Maxfiylik siyosati</Link>
        {cfg?.supportUsername && <a href={`https://t.me/${cfg.supportUsername}`}>Aloqa: @{cfg.supportUsername}</a>}
      </footer>
    </div>
  );
}
