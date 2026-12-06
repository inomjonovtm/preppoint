import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode, type RefObject } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { AppConfig, PayProvider } from '@marra/shared';
import { getConfig } from '../api';
import { Logo, LogoMark } from '../components/logo';
import { TgIcon, WebLoginDialog, hasPendingLogin } from './WebLogin';
import './landing.css';

/**
 * PrepPoint ochiq sahifasi (brauzerda, kirmagan foydalanuvchi) — docs/mockups/simple-v3.html, 1-qism, kengaytirilgan:
 * hero (yuklanish ketma-ketligi, suzuvchi imtihon kartalari + parallaks, reja kartasi), imtihonlar lentasi,
 * «Qanday ishlaydi» (chiziq chiziladi), ilova namoyishi, mock 1:1, AI Speaking, xatolar daftari va lug'at,
 * raqamlar, narxlar (/api/config), savollar, yakuniy chaqiriq va footer.
 * Harakat: transform/opacity, IntersectionObserver bilan ko'rinishga kirganda; `prefers-reduced-motion` da
 * hammasi to'xtaydi (yakuniy holat ko'rsatiladi). Tashqi kutubxona yo'q.
 */

type V = CSSProperties & Record<`--${string}`, string | number>;

const PROVIDER: Record<PayProvider, string> = { payme: 'Payme', click: 'Click', uzum: 'Uzum', stars: 'Telegram Stars' };
const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

// ── harakat yordamchilari ──

function useReducedMotion(): boolean {
  const [r, setR] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const m = window.matchMedia('(prefers-reduced-motion: reduce)');
    const f = () => setR(m.matches);
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  return r;
}

/** Element ko'rinishdami (aylanish sikllari faqat shunda ishlaydi). */
function useInView<T extends Element>(ref: RefObject<T>, threshold = 0.25): boolean {
  const [v, setV] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return void setV(true);
    const io = new IntersectionObserver(([e]) => setV(e.isIntersecting), { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, threshold]);
  return v;
}

/** `.lp-rv` elementlar ko'rinishga kirganda bir marta `.in` oladi (har xil kirish turlari — CSS'da data-rv). */
function useReveal(root: RefObject<HTMLElement>) {
  useEffect(() => {
    const els = root.current?.querySelectorAll<HTMLElement>('.lp-rv') ?? [];
    if (typeof IntersectionObserver === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      els.forEach((e) => e.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.15, rootMargin: '0px 0px -6% 0px' },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [root]);
}

/** 0 → 1 sikl: `period` ms, faqat `on` bo'lsa. Kamaytirilgan harakatda — o'zgarmas. */
function useLoop(on: boolean, period: number, reduced: boolean): number {
  const [p, setP] = useState(0);
  const cur = useRef(0);
  useEffect(() => {
    if (reduced || !on) return;
    let raf = 0;
    let last = 0;
    const t0 = performance.now() - cur.current * period;
    const f = (now: number) => {
      // ~12 kadr/s yetarli (matn va qadamlar) — asosiy oqim bo'sh qoladi; silliqlikni CSS o'tishlari beradi
      if (now - last > 80) {
        last = now;
        cur.current = (Math.max(0, now - t0) % period) / period;
        setP(cur.current);
      }
      raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(raf);
  }, [on, period, reduced]);
  return p;
}

/** Sanab chiqish: ko'rinishga kirganda 0 dan `to` gacha. */
function CountUp({ to, decimals = 0, dur = 1400, suffix = '' }: { to: number; decimals?: number; dur?: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, 0.6);
  const reduced = useReducedMotion();
  const [v, setV] = useState(reduced ? to : 0);
  // boshlanish vaqti saqlanadi: effekt qayta ishga tushsa (StrictMode, ko'rinishdan chiqib-kirish) davom etadi
  const t0 = useRef<number | null>(null);
  useEffect(() => {
    if (reduced) return void setV(to);
    if (!seen && t0.current === null) return;
    if (t0.current === null) t0.current = performance.now();
    const start = t0.current;
    let raf = 0;
    const step = decimals ? Math.pow(10, -decimals) : 1;
    const f = (now: number) => {
      const k = Math.min(1, Math.max(0, (now - start) / dur));
      // faqat ko'rinadigan qiymat o'zgarganda yangilanadi (har kadrda emas)
      const next = Math.round((to * (1 - Math.pow(1 - k, 3))) / step) * step;
      setV((prev) => (prev === next ? prev : next));
      if (k < 1) raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(raf);
  }, [seen, to, dur, reduced]);
  return (
    // yakuniy son eni oldindan band qilinadi — sanash paytida raqamlar va qo'shni matn qimirlamaydi
    <span ref={ref} className="lp-num">
      <span className="lp-num-size" aria-hidden="true">
        {decimals ? to.toFixed(decimals) : fmt(to)}
        {suffix}
      </span>
      <span className="lp-num-val">
        {decimals ? v.toFixed(decimals) : fmt(v)}
        {suffix}
      </span>
    </span>
  );
}

// ── sahifa ──

export function Landing() {
  const [cfg, setCfg] = useState<AppConfig | null>(null);
  const loc = useLocation();
  const nav = useNavigate();
  const st = (loc.state ?? {}) as { next?: string; login?: boolean };
  const [login, setLogin] = useState(() => !!st.login || hasPendingLogin());
  // foydalanuvchi «Kirish»ni o'zi bosdimi (telefonda bot shunda darhol ochiladi)
  const [clicked, setClicked] = useState(false);
  const next = st.next && st.next.startsWith('/') && !st.next.startsWith('//') ? st.next : '/';
  const root = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    getConfig().then(setCfg).catch(() => setCfg(null));
  }, []);
  useEffect(() => {
    const prev = document.title;
    document.title = "PrepPoint — SAT, IELTS va CEFR'ga reja bilan tayyorlan";
    return () => {
      document.title = prev;
    };
  }, []);
  useReveal(root);
  useEffect(() => {
    const f = () => setScrolled(window.scrollY > 8);
    f();
    window.addEventListener('scroll', f, { passive: true });
    return () => window.removeEventListener('scroll', f);
  }, []);

  const bot = cfg?.botUsername || 'marrauzbot';
  const tgStart = cfg?.miniAppShortName ? `https://t.me/${bot}/${cfg.miniAppShortName}` : `https://t.me/${bot}`;
  const openLogin = useCallback(() => {
    setClicked(true);
    setLogin(true);
  }, []);
  const closeLogin = useCallback(() => {
    setLogin(false);
    setClicked(false);
    if (st.login) nav('/', { replace: true, state: null });
  }, [nav, st.login]);

  /** Langarlar: yopishqoq menyu ostiga silliq (kamaytirilgan harakatda — darhol). */
  const go = (id: string) => (e: MouseEvent) => {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    history.replaceState(history.state, '', `#${id}`);
  };

  return (
    <div className={`lp${login ? ' lp-modal-open' : ''}`} ref={root}>
      <a className="lp-skip" href="#asosiy">Asosiy qismga o'tish</a>
      <header className={`lp-nav${scrolled ? ' scrolled' : ''}`}>
        <div className="lp-wrap lp-nav-in">
          <a className="lp-logo" href="/" aria-label="PrepPoint — bosh sahifa">
            <Logo size={32} />
          </a>
          <nav aria-label="Sahifa bo'limlari">
            <a href="#qanday" onClick={go('qanday')}>Qanday ishlaydi</a>
            <a href="#imtihonlar" onClick={go('imtihonlar')}>Imtihonlar</a>
            <a href="#imkoniyatlar" onClick={go('imkoniyatlar')}>Imkoniyatlar</a>
            <a href="#narxlar" onClick={go('narxlar')}>Narxlar</a>
            <a href="#savollar" onClick={go('savollar')}>Savollar</a>
          </nav>
          <button type="button" className="lp-btn ghost lp-btn-sm" onClick={openLogin}>Kirish</button>
        </div>
      </header>

      <main id="asosiy">
        <Hero tgStart={tgStart} onLogin={openLogin} reduced={reduced} />
        <ExamStrip />
        <Steps />
        <Demo reduced={reduced} />
        <Mocks reduced={reduced} />
        <Speaking reduced={reduced} />
        <Memory reduced={reduced} />
        <Numbers />
        <Pricing cfg={cfg} onLogin={openLogin} />
        <Faq cfg={cfg} bot={bot} />
        <FinalCta tgStart={tgStart} onLogin={openLogin} />
      </main>

      <footer className="lp-foot">
        <div className="lp-wrap lp-foot-in">
          <div className="lp-foot-brand">
            <Logo size={28} />
            <p>SAT, IELTS va CEFR Multilevel'ga aniq reja bilan tayyorgarlik.</p>
          </div>
          <nav aria-label="Huquqiy hujjatlar va aloqa">
            <a href="/legal/offer">Ommaviy oferta</a>
            <a href="/legal/privacy">Maxfiylik siyosati</a>
            <a href={`https://t.me/${bot}`} target="_blank" rel="noopener noreferrer">Telegram bot</a>
          </nav>
          <small>© {new Date().getFullYear()} PrepPoint</small>
        </div>
      </footer>

      {login && <WebLoginDialog next={next} onClose={closeLogin} openBot={clicked} />}
    </div>
  );
}

// ── Hero ──

const HEAD = ['Imtihonga', 'aniq', 'reja', 'bilan', 'tayyorlan.'];
const Check = () => (
  <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true">
    <path d="M2.5 6.2 5 8.5l4.5-5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

function Hero({ tgStart, onLogin, reduced }: { tgStart: string; onLogin: () => void; reduced: boolean }) {
  const stack = useRef<HTMLDivElement>(null);
  const hero = useRef<HTMLElement>(null);
  const visible = useInView(hero, 0.1);

  // parallaks: sichqoncha (faqat aniq ko'rsatkichli qurilmada) va aylantirish — CSS o'zgaruvchilari, rAF bilan
  useEffect(() => {
    const el = stack.current;
    if (!el || reduced) return;
    let raf = 0;
    let mx = 0;
    let my = 0;
    const apply = () => {
      raf = 0;
      el.style.setProperty('--mx', mx.toFixed(3));
      el.style.setProperty('--my', my.toFixed(3));
      el.style.setProperty('--sy', Math.min(1.5, window.scrollY / 600).toFixed(3));
    };
    const ask = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    const fine = window.matchMedia('(pointer: fine)').matches;
    const onMove = (e: PointerEvent) => {
      mx = (e.clientX / window.innerWidth) * 2 - 1;
      my = (e.clientY / window.innerHeight) * 2 - 1;
      ask();
    };
    if (fine) window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', ask, { passive: true });
    return () => {
      if (fine) window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', ask);
      cancelAnimationFrame(raf);
    };
  }, [reduced]);

  // reja kartasi: vazifalar navbat bilan belgilanadi, so'ng qaytadan
  const p = useLoop(visible, 6400, reduced);
  const done = reduced ? 1 : p < 0.18 ? 0 : p < 0.4 ? 1 : p < 0.62 ? 2 : 3;
  const rows = ['Algebra · 10 savol', 'Reading · 1 matn', 'Takrorlash · 6 xato'];

  return (
    <section className="lp-hero lp-wrap" ref={hero} aria-labelledby="lp-h1">
      <div className="lp-hero-copy">
        <span className="lp-tag ld" style={{ '--d': '0.05s' } as V}>SAT · IELTS · CEFR Multilevel</span>
        <h1 id="lp-h1" className="lp-h1">
          {HEAD.map((w, i) => (
            <span key={w} className={`lp-wm${w === 'aniq' || w === 'reja' ? ' lp-mark' : ''}`} style={{ '--d': `${0.12 + i * 0.07}s` } as V}>
              <span className="lp-w">{w}</span>
            </span>
          ))}
        </h1>
        <p className="lp-lead ld" style={{ '--d': '0.5s' } as V}>
          Darajangizni bepul aniqlaymiz, imtihon sanangizgacha kunlik reja tuzamiz va har kuni nima qilishni aytamiz.
        </p>
        <div className="lp-cta ld" style={{ '--d': '0.6s' } as V}>
          <a className="lp-btn ink" href={tgStart} target="_blank" rel="noopener noreferrer"><TgIcon />Telegram'da boshlash</a>
          <button type="button" className="lp-btn ghost" onClick={onLogin}>Brauzerda kirish</button>
        </div>
        <div className="lp-small ld" style={{ '--d': '0.7s' } as V}>Daraja testi bepul · 2 200+ savol · AI Speaking imtihonchi</div>
      </div>

      <div className="lp-stack" ref={stack} aria-hidden="true">
        <ExCard cls="s" k={1.2} d={0.35} t="SAT" sub="400–1600" />
        <ExCard cls="i" k={0.7} d={0.45} t="IELTS" sub="Band 0–9" />
        <ExCard cls="m" k={1} d={0.55} t="AI Speaking" sub="Band 6.5" />
        <ExCard cls="c" k={0.5} d={0.65} t="CEFR" sub="B1 · B2 · C1" />
        <div className="lp-px lp-plan-px" style={{ '--k': 1.6 } as V}>
          <div className="lp-plan ld-pop" style={{ '--d': '0.85s' } as V}>
            <div className="lp-plan-h">
              <b>Bugungi reja</b>
              <span>45 daq</span>
            </div>
            {rows.map((r, i) => (
              <div key={r} className={`lp-pc${i < done ? ' done' : ''}`}>
                <i className="lp-dot"><Check /></i>
                <span>{r}</span>
              </div>
            ))}
            <div className="lp-plan-bar"><i style={{ transform: `scaleX(${done / 3})` }} /></div>
            <small>{done} / 3 bajarildi</small>
          </div>
        </div>
      </div>
    </section>
  );
}

function ExCard({ cls, k, d, t, sub }: { cls: string; k: number; d: number; t: string; sub: string }) {
  return (
    <div className={`lp-px lp-px-${cls}`} style={{ '--k': k } as V}>
      <div className="ld-drop" style={{ '--d': `${d}s` } as V}>
        <div className={`lp-ex ${cls}`}>
          {t}
          <small>{sub}</small>
        </div>
      </div>
    </div>
  );
}

// ── Imtihonlar lentasi ──

const STRIP: [string, string][] = [
  ['SAT', 'sat'],
  ['IELTS', 'ielts'],
  ['CEFR Multilevel', 'cefr'],
];

function ExamStrip() {
  const group = (n: number) => (
    <ul className="lp-mq-g" aria-hidden={n > 0 || undefined} key={n}>
      {STRIP.map(([t, c]) => (
        <li key={t}>
          <i className={`lp-mq-dot ${c}`} />
          {t}
        </li>
      ))}
    </ul>
  );
  return (
    <section className="lp-mq" aria-label="Imtihonlar">
      <div className="lp-mq-track">{[0, 1, 2, 3].map(group)}</div>
    </section>
  );
}

// ── Qanday ishlaydi ──

function SecHead({ id, kicker, title, children, light }: { id: string; kicker: string; title: ReactNode; children?: ReactNode; light?: boolean }) {
  return (
    <div className={`lp-sh lp-rv${light ? ' light' : ''}`} data-rv="up">
      <span className="lp-kicker">{kicker}</span>
      <h2 id={id}>{title}</h2>
      {children && <p>{children}</p>}
    </div>
  );
}

function Steps() {
  const steps = [
    ["Yo'nalishni tanlang", 'SAT, IELTS yoki CEFR — maqsad ball va imtihon sanasi.'],
    ['Bepul daraja testi', '25–30 daqiqada qaysi mavzular kuchli, qaysilari zaif ekanini bilib olamiz.'],
    ['Har kuni bitta reja', 'Oson boshlab, imtihonga qadar asta-sekin qiyinlashadi. Siz faqat «Boshlash»ni bosasiz.'],
  ];
  return (
    <section id="qanday" className="lp-sec lp-wrap" aria-labelledby="lp-steps-t">
      <SecHead id="lp-steps-t" kicker="Qanday ishlaydi" title="Uch qadam — va reja tayyor" />
      <div className="lp-steps lp-rv" data-rv="line">
        {steps.map(([h, p], i) => (
          <article key={h} className="lp-step" style={{ '--i': i } as V}>
            <div className="lp-n">{i + 1}</div>
            <h3>{h}</h3>
            <p>{p}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

// ── Ilova namoyishi (telefon) ──

function Demo({ reduced }: { reduced: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const on = useInView(ref, 0.3);
  const p = useLoop(on, 7000, reduced);
  const done = reduced ? 1 : p < 0.15 ? 0 : p < 0.38 ? 1 : p < 0.6 ? 2 : 3;
  const tasks: [string, string][] = [
    ["Lug'at · 20 so'z", '5 daqiqa'],
    ['Algebra · 10 savol', '15 daqiqa'],
    ['Takrorlash · 6 xato', '8 daqiqa'],
  ];
  return (
    <section className="lp-sec lp-wrap lp-demo" aria-labelledby="lp-demo-t">
      <div className="lp-demo-copy">
        <SecHead id="lp-demo-t" kicker="Har kuni" title="Ochasiz — bugun nima qilish kerakligi tayyor">
          Bugungi reja imtihon sanangiz, darajangiz va xatolaringizdan tuziladi. Bitta katta «Boshlash» tugmasi — qolganini ilova o'zi hal qiladi.
        </SecHead>
        <ul className="lp-ticks lp-rv" data-rv="left">
          <li>Reja imtihon sanasigacha kunma-kun</li>
          <li>Qiyinlik darajangizga qarab asta-sekin oshadi</li>
          <li>Telefon va kompyuterda — brauzerda ham, Telegram'da ham</li>
        </ul>
      </div>
      <div className="lp-phone-wrap lp-rv" data-rv="zoom" ref={ref}>
        <div className="lp-phone" role="img" aria-label="Ilova namunasi: Bugun ekrani">
          <div className="lp-ph-top">
            <span>
              <small>Shanba, 6-dekabr</small>
              <b>Salom, Umid</b>
            </span>
            <em className="lp-streak">{done === 3 ? 6 : 5} kun ketma-ket</em>
          </div>
          <div className="lp-ph-next">
            <small>Bugungi reja · 3 vazifa · 28 daq</small>
            <b>Algebra: chiziqli tenglamalar</b>
            <span>10 savol · o'rta daraja</span>
            <i className="lp-ph-btn">Boshlash</i>
          </div>
          <div className="lp-ph-list">
            {tasks.map(([t, m], i) => (
              <div key={t} className={`lp-ph-row${i < done ? ' done' : ''}`}>
                <i className="lp-dot"><Check /></i>
                <span><b>{t}</b><small>{i < done ? 'bajarildi' : m}</small></span>
              </div>
            ))}
          </div>
          <div className="lp-ph-mini">
            <div className="lp-ring-box">
              <svg viewBox="0 0 44 44" width="40" height="40" className="lp-ring" aria-hidden="true">
                <circle cx="22" cy="22" r="18" />
                <circle cx="22" cy="22" r="18" className="lp-fill" style={{ strokeDashoffset: (113.1 * (1 - (0.34 + done * 0.2))).toFixed(1) }} />
              </svg>
              <span><b>{1180 + done * 20}</b><small>maqsad 1450</small></span>
            </div>
            <div><b>38</b><small>kun qoldi</small></div>
          </div>
          <div className="lp-ph-tab"><i className="on">Bugun</i><i>Testlar</i><i>Lug'at</i><i>Profil</i></div>
        </div>
        <div className={`lp-chip lp-chip-a${done >= 1 ? ' on' : ''}`} aria-hidden="true">+20 so'z o'rganildi</div>
        <div className={`lp-chip lp-chip-b${done >= 3 ? ' on' : ''}`} aria-hidden="true">Bugungi reja bajarildi</div>
      </div>
    </section>
  );
}

// ── Mock testlar 1:1 ──

const SIM: Record<'sat' | 'ielts', { label: string; steps: [string, number, number][] }> = {
  // [nom, daqiqa, savollar soni] — docs/EXAM_FORMATS.md
  sat: { label: 'SAT', steps: [['Reading & Writing · 1-modul', 32, 27], ['Reading & Writing · 2-modul', 32, 27], ['Math · 1-modul', 35, 22], ['Math · 2-modul', 35, 22]] },
  ielts: { label: 'IELTS', steps: [['Listening', 30, 40], ['Reading', 60, 40], ['Writing', 60, 2], ['Speaking', 14, 3]] },
};

function Mocks({ reduced }: { reduced: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const on = useInView(ref, 0.3);
  const p = useLoop(on, 16000, reduced);
  const exam: 'sat' | 'ielts' = p < 0.5 ? 'sat' : 'ielts';
  const local = reduced ? 0.4 : (p % 0.5) * 2;
  const sim = SIM[exam];
  const n = sim.steps.length;
  const idx = Math.min(n - 1, Math.floor(local * n));
  const stepP = Math.min(1, local * n - idx);
  const [name, min, qs] = sim.steps[idx];
  const left = Math.round(min * 60 * (1 - stepP));
  const answered = Math.min(qs, Math.floor(stepP * qs));
  const shown = Math.min(qs, 27);
  const lit = Math.round((answered / qs) * shown);
  return (
    <section id="imtihonlar" className="lp-sec lp-wrap" aria-labelledby="lp-mock-t">
      <div className="lp-dark">
        <div className="lp-dark-copy">
          <SecHead id="lp-mock-t" kicker="Mock testlar" title="Haqiqiy imtihon formati — 1:1" light>
            Rasmiy tuzilma, vaqt va ball shkalasi: SAT modullari, IELTS'ning 4 ko'nikmasi va CEFR Multilevel bo'limlari.
          </SecHead>
          <div className="lp-exgrid">
            <div className="lp-exi sat lp-rv" data-rv="up" style={{ '--i': 0 } as V}><b>SAT</b><span>4 modul · 98 savol · 400–1600</span></div>
            <div className="lp-exi ielts lp-rv" data-rv="up" style={{ '--i': 1 } as V}><b>IELTS</b><span>Listening, Reading, Writing, Speaking · Band 0–9</span></div>
            <div className="lp-exi cefr lp-rv" data-rv="up" style={{ '--i': 2 } as V}><b>CEFR Multilevel</b><span>4 bo'lim · B1 · B2 · C1</span></div>
          </div>
        </div>
        <div className="lp-sim lp-rv" data-rv="right" ref={ref} aria-hidden="true">
          <div className="lp-sim-tabs">
            {(['sat', 'ielts'] as const).map((e) => (
              <i key={e} className={exam === e ? `on ${e}` : ''}>{SIM[e].label}</i>
            ))}
          </div>
          <div className="lp-sim-head">
            <span>{name}</span>
            <b className="lp-timer">{String(Math.floor(left / 60)).padStart(2, '0')}:{String(left % 60).padStart(2, '0')}</b>
          </div>
          <div className="lp-sim-bar"><i className={exam} style={{ transform: `scaleX(${stepP.toFixed(3)})` }} /></div>
          <ol className="lp-sim-steps">
            {sim.steps.map(([s, m], i) => (
              <li key={s} className={i < idx ? 'past' : i === idx ? 'cur' : ''}>
                <i>{i < idx ? <Check /> : i + 1}</i>
                <span>{s}</span>
                <small>{m} daq</small>
              </li>
            ))}
          </ol>
          <div className="lp-sim-q">
            <small>Savol {Math.max(1, answered)} / {qs}</small>
            <div className="lp-qdots">
              {Array.from({ length: shown }, (_, i) => (
                <i key={i} className={i < lit ? `on ${exam}` : ''} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ── AI Speaking ──

const BARS = 36;
const CRIT: [string, number][] = [
  ['Fluency & Coherence', 6.5],
  ['Lexical Resource', 6],
  ['Grammar', 6.5],
  ['Pronunciation', 7],
];

function Speaking({ reduced }: { reduced: boolean }) {
  return (
    <section id="imkoniyatlar" className="lp-sec lp-wrap" aria-labelledby="lp-ai-t">
      <div className="lp-lime">
        <div className="lp-lime-copy">
          <SecHead id="lp-ai-t" kicker="AI Speaking" title="Imtihonchi ovoz bilan so'raydi, mezonlar bo'yicha baholaydi">
            IELTS va CEFR Multilevel Speaking: savollar ovozli, javobingiz yoziladi va rasmiy mezonlar bo'yicha taxminiy ball hamda izoh beriladi.
          </SecHead>
          <ul className="lp-ticks dark lp-rv" data-rv="left">
            <li>Part 1, 2, 3 — haqiqiy imtihon tartibida</li>
            <li>Har mezon bo'yicha ball va nimani yaxshilash kerakligi</li>
            <li>Writing ham: Task 1 va Task 2 bahosi</li>
          </ul>
        </div>
        <div className="lp-ai">
          <div className="lp-cue lp-rv" data-rv="tilt">
            <div className="lp-cue-h"><span className="lp-rec" aria-hidden="true" />Part 2 · Cue card<span className="lp-cue-t">01:24</span></div>
            <p>Describe a place you visited that you would like to return to.</p>
            <div className={`lp-wave${reduced ? ' still' : ''}`} aria-hidden="true">
              {Array.from({ length: BARS }, (_, i) => (
                <i key={i} style={{ '--h': (0.25 + 0.75 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.45))).toFixed(2), '--t': `${(0.7 + (i % 5) * 0.13).toFixed(2)}s`, '--dl': `${(-(i % 7) * 0.11).toFixed(2)}s` } as V} />
              ))}
            </div>
          </div>
          <div className="lp-band lp-rv" data-rv="up" style={{ '--i': 2 } as V}>
            <div className="lp-band-h">
              <span>Namuna natija</span>
              <b><CountUp to={6.5} decimals={1} dur={1600} /></b>
              <small>IELTS band · CEFR B2</small>
            </div>
            {CRIT.map(([c, v], i) => (
              <div key={c} className="lp-crit" style={{ '--i': i } as V}>
                <span>{c}</span>
                <div className="lp-crit-bar"><i style={{ '--w': (v / 9).toFixed(3) } as V} /></div>
                <b>{v.toFixed(1)}</b>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ── Xatolar daftari va lug'at ──

const WORDS: [string, string, string, string][] = [
  ['allocate', "fe'l", 'ajratmoq, taqsimlamoq', 'Funds were allocated to research.'],
  ['significant', 'sifat', 'muhim, sezilarli', 'A significant rise in prices.'],
  ['sustainable', 'sifat', 'barqaror, uzoq muddatli', 'Sustainable energy sources.'],
];

function Memory({ reduced }: { reduced: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const on = useInView(ref, 0.3);
  const p = useLoop(on, 9000, reduced);
  const w = Math.floor(p * WORDS.length) % WORDS.length;
  const flipped = !reduced && (p * WORDS.length) % 1 > 0.45;
  const [word, pos, tr, ex] = WORDS[w];
  return (
    <section className="lp-sec lp-wrap" aria-labelledby="lp-mem-t">
      <SecHead id="lp-mem-t" kicker="Eslab qolish" title="Xatolar qaytadi, so'zlar yodda qoladi" />
      <div className="lp-mem" ref={ref}>
        <article className="lp-mcard lp-rv" data-rv="left">
          <h3>Xatolar daftari</h3>
          <p>Xato qilgan savolingiz 1, 3, 7, 14 va 30 kundan keyin qayta so'raladi — to'liq o'zlashtirmaguningizcha.</p>
          <ul className="lp-mist">
            <li className="lp-lp-rv" data-rv="up" style={{ '--i': 1 } as V}><span className="lp-pill sat">Algebra</span><b>3x − 7 = 11 bo'lsa, x = ?</b><small>ertaga</small></li>
            <li className="lp-lp-rv" data-rv="up" style={{ '--i': 2 } as V}><span className="lp-pill ielts">Reading</span><b>True / False / Not given</b><small>3 kundan keyin</small></li>
            <li className="lp-lp-rv" data-rv="up" style={{ '--i': 3 } as V}><span className="lp-pill milliy">Writing</span><b>Task 2: kirish qismi</b><small>7 kundan keyin</small></li>
          </ul>
          <div className="lp-srs" aria-hidden="true">
            {[1, 3, 7, 14, 30].map((d) => (
              <span key={d}><i />{d} kun</span>
            ))}
            <b className="lp-srs-run" />
          </div>
        </article>
        <article className="lp-mcard coral lp-rv" data-rv="right">
          <h3>Lug'at</h3>
          <p>1 890 so'z: kuniga 20 tadan, kartochka va o'yin kabi mashqlar. Qiyin so'zlar tez-tez qaytadi.</p>
          <div className="lp-flip-box" aria-hidden="true">
            <div className={`lp-flip${flipped ? ' lp-flipped' : ''}`}>
              <div className="lp-face front">
                <small>{pos}</small>
                <b>{word}</b>
                <span>tarjimasini eslang…</span>
              </div>
              <div className="lp-face rear">
                <small>{word}</small>
                <b>{tr}</b>
                <span>{ex}</span>
              </div>
            </div>
          </div>
          <div className="lp-vprog"><span>Bugungi so'zlar</span><b>{12 + w * 3} / 20</b></div>
        </article>
      </div>
    </section>
  );
}

// ── Raqamlar ──

function Numbers() {
  return (
    <section className="lp-sec lp-wrap" aria-label="PrepPoint raqamlarda">
      <div className="lp-nums">
        <div className="lp-lp-rv" data-rv="up" style={{ '--i': 0 } as V}><CountUp to={2200} suffix="+" /><span>savol</span></div>
        <div className="lp-lp-rv" data-rv="up" style={{ '--i': 1 } as V}><CountUp to={170} suffix="+" /><span>test va mock</span></div>
        <div className="lp-lp-rv" data-rv="up" style={{ '--i': 2 } as V}><CountUp to={1890} /><span>lug'at so'zi</span></div>
        <div className="lp-lp-rv" data-rv="up" style={{ '--i': 3 } as V}><CountUp to={3} dur={900} /><span>imtihon yo'nalishi</span></div>
      </div>
    </section>
  );
}

// ── Narxlar ──

function Pricing({ cfg, onLogin }: { cfg: AppConfig | null; onLogin: () => void }) {
  const [yearly, setYearly] = useState(false);
  const m = cfg?.plansUzs?.pro.monthly ?? 0;
  const y = cfg?.plansUzs?.pro.yearly ?? 0;
  const saving = m && y ? Math.max(0, Math.round((1 - y / ((m * 365) / 30)) * 100)) : 0;
  const free = cfg?.free;
  const freeList = [
    'Bepul daraja testi',
    free ? `Kuniga ${free.practicePerDay} ta mashq testi` : 'Kunlik mashq testlari',
    ...(free && free.mocksPerMonth > 0 ? [`Oyiga ${free.mocksPerMonth} ta to'liq mock`] : []),
    "Lug'at kartochkalari",
    'Xatolar daftari',
  ];
  return (
    <section id="narxlar" className="lp-sec lp-wrap" aria-labelledby="lp-price-t">
      <SecHead id="lp-price-t" kicker="Narxlar" title="Bepul boshlang, tayyor bo'lganda — Pro">
        Narxlar so'mda, to'lov ommaviy oferta asosida.
      </SecHead>
      <div className="lp-price">
        <article className="lp-plan-c lp-rv" data-rv="left">
          <b className="lp-plan-n">Bepul</b>
          <div className="lp-p">0 so'm</div>
          <small className="lp-p-sub">muddatsiz</small>
          <ul>{freeList.map((f) => <li key={f}>{f}</li>)}</ul>
          <button type="button" className="lp-btn ghost2" onClick={onLogin}>Bepul boshlash</button>
        </article>
        <article className="lp-plan-c pro lp-rv" data-rv="right">
          <div className="lp-plan-top">
            <b className="lp-plan-n">PrepPoint Pro</b>
            <div className="lp-seg" role="group" aria-label="To'lov muddati">
              <button type="button" aria-pressed={!yearly} className={!yearly ? 'on' : ''} onClick={() => setYearly(false)}>Oylik</button>
              <button type="button" aria-pressed={yearly} className={yearly ? 'on' : ''} onClick={() => setYearly(true)}>Yillik</button>
            </div>
          </div>
          <div className="lp-p" aria-live="polite">
            {cfg && m ? `${fmt(yearly ? y : m)} so'm` : '…'}
            <small> / {yearly ? 'yil' : 'oy'}</small>
          </div>
          <small className="lp-p-sub">{yearly ? (saving > 0 ? `oylikka nisbatan ${saving}% tejaysiz` : '365 kun') : '30 kun'}</small>
          <ul>
            <li>Imtihon sanasigacha shaxsiy reja</li>
            <li>Cheksiz mock testlar va har javobga izoh</li>
            <li>AI Speaking va Writing bahosi</li>
            <li>Mavzular bo'yicha to'liq statistika</li>
          </ul>
          <button type="button" className="lp-btn lime" onClick={onLogin}>Pro bilan boshlash</button>
        </article>
      </div>
    </section>
  );
}

// ── Savollar ──

function Faq({ cfg, bot }: { cfg: AppConfig | null; bot: string }) {
  const [open, setOpen] = useState<number | null>(0);
  const methods = (cfg?.payMethods ?? []).filter((p) => p !== 'stars').map((p) => PROVIDER[p]);
  const stars = cfg?.payMethods?.includes('stars');
  const free = cfg?.free;
  const items: [string, string][] = [
    ['PrepPoint bepulmi?', `Ha, boshlash bepul: daraja testi, ${free ? `kuniga ${free.practicePerDay} ta mashq testi` : 'kunlik mashq testlari'}, lug'at va xatolar daftari. Pro imtihon sanasigacha to'liq reja, cheksiz mock testlar, izohlar va AI bahosini ochadi.`],
    ['Saytga qanday kiraman? Parol kerakmi?', `Parol yo'q. «Kirish»ni bosing — Telegram'da @${bot} ochiladi, qurilmangizni tekshirib «Tasdiqlash»ni bosasiz va sayt o'zi kiradi. Kompyuterda QR kodni telefon bilan skanerlash ham mumkin. Xuddi shu hisob Telegram ichida ham ishlaydi.`],
    ["Qanday to'lash mumkin?", `${methods.length ? `${methods.join(', ')} orqali so'mda` : "Mahalliy to'lov tizimlari orqali so'mda"}${stars ? ', Telegram ichida esa Telegram Stars bilan ham' : ''}. To'lovdan so'ng Pro bir necha soniyada yoqiladi, chek ilovada saqlanadi.`],
    ['Imtihon sanasini qayerdan bilaman?', "Yo'nalishni tanlaganingizda rasmiy imtihon sanalari taqvimda belgilangan bo'ladi. Sanani tanlaysiz — reja aynan shu kungacha tuziladi."],
    ['AI Speaking qanday ishlaydi?', "Imtihonchi savolni ovoz bilan beradi, siz mikrofonga javob berasiz. Javobingiz matnga o'giriladi va IELTS yoki CEFR mezonlari bo'yicha taxminiy ball, xatolar va yaxshilash bo'yicha maslahat bilan baholanadi."],
    ["O'quv markazlari uchun ham bormi?", "Ha. O'quvchilar ilovada o'z o'quv markaziga qo'shiladi, markaz esa ularning natijalari va tayyorgarligini kuzatib boradi. Hamkorlik uchun botdagi «Bog'lanish» orqali yozing."],
  ];
  return (
    <section id="savollar" className="lp-sec lp-wrap lp-faq-sec" aria-labelledby="lp-faq-t">
      <SecHead id="lp-faq-t" kicker="Savollar" title="Ko'p so'raladigan savollar" />
      <div className="lp-faq lp-rv" data-rv="up">
        {items.map(([q, a], i) => {
          const on = open === i;
          return (
            <div key={q} className={`lp-qa${on ? ' on' : ''}`}>
              <h3>
                <button type="button" aria-expanded={on} aria-controls={`lp-a-${i}`} id={`lp-q-${i}`} onClick={() => setOpen(on ? null : i)}>
                  <span>{q}</span>
                  <i aria-hidden="true" />
                </button>
              </h3>
              <div className="lp-a" id={`lp-a-${i}`} role="region" aria-labelledby={`lp-q-${i}`}>
                <div>
                  <p>{a}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

// ── Yakuniy chaqiriq ──

function FinalCta({ tgStart, onLogin }: { tgStart: string; onLogin: () => void }) {
  return (
    <section className="lp-sec lp-wrap" aria-labelledby="lp-final-t">
      <div className="lp-final lp-rv" data-rv="zoom">
        <div className="lp-final-shapes" aria-hidden="true">
          <i className="a" />
          <i className="b" />
          <i className="c" />
        </div>
        <LogoMark size={56} light />
        <h2 id="lp-final-t">Bugun boshlang — daraja testi bepul.</h2>
        <p>25–30 daqiqada darajangizni bilib olasiz va ertangi kun uchun reja tayyor bo'ladi.</p>
        <div className="lp-cta">
          <a className="lp-btn lime" href={tgStart} target="_blank" rel="noopener noreferrer"><TgIcon />Telegram'da boshlash</a>
          <button type="button" className="lp-btn ghost" onClick={onLogin}>Brauzerda kirish</button>
        </div>
      </div>
    </section>
  );
}
