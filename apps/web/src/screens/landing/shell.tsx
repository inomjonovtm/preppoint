/**
 * Ochiq sahifalarning umumiy qismi: menyu, footer, kirish oynasi, /api/config, sahifa meta-ma'lumotlari, harakat
 * yordamchilari va bir nechta sahifada takrorlanadigan bo'limlar (narxlar, yakuniy chaqiriq).
 * Uslub: krem / oq / qora + imtihon ranglari, tekis yuzalar va kapsula tugmalar (soya, gradient, 3D «lab» yo'q).
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode, type RefObject } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { AppConfig, PayProvider } from '@marra/shared';
import { authMode, getConfig } from '../../api';
import { trackPublicPage } from '../../analytics';
import { Logo, LogoMark } from '../../components/logo';
import { TgIcon, WebLoginDialog, hasPendingLogin } from '../WebLogin';
import { UZ, type AiKey, type LCopy, type PayInfo } from './copy';
import { ORIGIN, ROUTE_META } from '../../seo';
import '@fontsource-variable/onest';
import '../landing.css';
// qo'llanma sahifalari lazy bo'lakda, lekin ularning tayyor HTML'i JS'dan oldin uslubli ko'rinsin — CSS asosiy faylda
import '../guides/guides.css';
import '../tools/tools.css';

export type V = CSSProperties & Record<`--${string}`, string | number>;

const PROVIDER: Record<PayProvider, string> = { payme: 'Payme', click: 'Click', uzum: 'Uzum', stars: 'Telegram Stars' };
export const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

const LangCtx = createContext<LCopy>(UZ);
export const useT = () => useContext(LangCtx);

// ── harakat yordamchilari ──

// boshlang'ich qiymat doim false: build vaqtida tayyorlangan HTML bilan birinchi chizish bir xil bo'lsin (hydrate)
export function useReducedMotion(): boolean {
  const [r, setR] = useState(false);
  useEffect(() => {
    const m = window.matchMedia('(prefers-reduced-motion: reduce)');
    const f = () => setR(m.matches);
    f();
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  return r;
}

/** Element ko'rinishdami (aylanish sikllari faqat shunda ishlaydi). */
export function useInView<T extends Element>(ref: RefObject<T>, threshold = 0.25): boolean {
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
function useReveal(root: RefObject<HTMLElement>, key: string) {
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
  }, [root, key]);
}

/** 0 → 1 sikl: `period` ms, faqat `on` bo'lsa. Kamaytirilgan harakatda — o'zgarmas. */
export function useLoop(on: boolean, period: number, reduced: boolean): number {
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

/**
 * Sanab chiqish: ko'rinishga kirganda 0 dan `to` gacha. HTML'da (build vaqtida tayyorlangan) va JS'siz — yakuniy son;
 * sahifa ochilganda element ekrandan pastda bo'lsa, ko'rinmay turib 0 ga tushadi va ko'rinishga kirganda sanaydi.
 */
export function CountUp({ to, decimals = 0, dur = 1400, suffix = '' }: { to: number; decimals?: number; dur?: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, 0.6);
  const reduced = useReducedMotion();
  const [v, setV] = useState(to);
  const [armed, setArmed] = useState(false);
  // boshlanish vaqti saqlanadi: effekt qayta ishga tushsa (StrictMode, ko'rinishdan chiqib-kirish) davom etadi
  const t0 = useRef<number | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (el.getBoundingClientRect().top > window.innerHeight) {
      setV(0);
      setArmed(true);
    }
  }, []);
  useEffect(() => {
    if (reduced) return void setV(to);
    if (!armed) return;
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
  }, [seen, armed, to, dur, reduced]);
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

export const Check = () => (
  <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true">
    <path d="M2.5 6.2 5 8.5l4.5-5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** AI qismi hali ishlamaydimi: config yuklangan va shu qism o'chiq. Config kelguncha — yo'q (sahifa sakramaydi). */
export const aiOff = (cfg: AppConfig | null, k?: AiKey): boolean => !!k && !!cfg?.ai && !cfg.ai[k];

export function Soon() {
  return <span className="lp-soon">{useT().soon}</span>;
}

/** Vositalar kartasi (AI ustoz, imtihon sahifalari): AI qismi o'chiq bo'lsa — «Tez orada». */
export function ToolCard({ c, name, sub, i, off }: { c: string; name: string; sub: string; i: number; off: boolean }) {
  return (
    <div className={`lp-tool ${c} lp-rv`} data-rv="up" style={{ '--i': i } as V}>
      <b>{name}{off && <Soon />}</b>
      <span>{sub}</span>
    </div>
  );
}

export function SecHead({ id, kicker, title, children, light, badge }: { id: string; kicker: string; title: ReactNode; children?: ReactNode; light?: boolean; badge?: ReactNode }) {
  return (
    <div className={`lp-sh lp-rv${light ? ' light' : ''}`} data-rv="up">
      <span className="lp-kicker">{kicker}</span>
      {badge}
      <h2 id={id}>{title}</h2>
      {children && <p>{children}</p>}
    </div>
  );
}

// ── sahifa meta-ma'lumotlari (qidiruv tizimlari JS'dan keyingi DOM'ni o'qiydi) ──


function usePageMeta(title: string, description: string, path: string, lang: string) {
  useEffect(() => {
    const head = document.head;
    const meta = head.querySelector<HTMLMetaElement>('meta[name="description"]');
    const canon = head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    document.title = title;
    if (meta) meta.content = description;
    if (canon) canon.href = `${ORIGIN}${path}`;
    document.documentElement.lang = lang;
    // chiqishda (masalan, kirgandan keyin ilova) — ilovaning o'zbekcha standart qiymatlari, oldingi sahifaniki emas
    return () => {
      const home = ROUTE_META['/'];
      document.title = home.title;
      if (meta) meta.content = home.description;
      if (canon) canon.href = `${ORIGIN}/`;
      document.documentElement.lang = 'uz';
    };
  }, [title, description, path, lang]);
}

// ── qobiq ──

export interface Shell {
  cfg: AppConfig | null;
  bot: string;
  tgStart: string;
  support: string;
  /** «Hamkor bo'lish»: bot markaz murojaatini ochadi. */
  partner: string;
  pay: PayInfo;
  openLogin: () => void;
  reduced: boolean;
  /** Kirgan foydalanuvchi (effektdan keyin; prerender va birinchi chizishda false). */
  authed: boolean;
  /** Shu sahifadagi langar: silliq aylantirish (yo'q bo'lsa — oddiy havola). */
  go: (id: string) => (e: MouseEvent) => void;
}

export function LandingShell({ t, path, description, home, nav, title, langHref, children }: {
  t: LCopy;
  /** Kanonik yo'l: '/', '/ru', '/sat' … */
  path: string;
  description: string;
  /** Bosh sahifa (uz yoki ru): footer langarlari shu sahifada; til almashtirgich ko'rinadi. */
  home: boolean;
  /** [langar id, matn]; id «/» bilan boshlansa — oddiy havola (boshqa sahifa). */
  nav: [string, string][];
  title: string;
  /** Shu sahifaning boshqa tildagi versiyasi (bo'lsa — til almashtirgich ko'rinadi). */
  langHref?: string;
  children: (s: Shell) => ReactNode;
}) {
  const [cfg, setCfg] = useState<AppConfig | null>(null);
  const loc = useLocation();
  const navTo = useNavigate();
  const st = (loc.state ?? {}) as { next?: string; login?: boolean };
  const [login, setLogin] = useState(() => !!st.login);
  // bot orqali kirish kutilayotgan bo'lsa — oyna qayta ochiladi (effektda: tayyor HTML bilan birinchi chizish bir xil)
  useEffect(() => {
    if (hasPendingLogin()) setLogin(true);
  }, []);
  // foydalanuvchi «Kirish»ni o'zi bosdimi (telefonda bot shunda darhol ochiladi)
  const [clicked, setClicked] = useState(false);
  const next = st.next && st.next.startsWith('/') && !st.next.startsWith('//') ? st.next : '/';
  const root = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  // telefonda pastki tugma: bosh qismdan o'tgach, yakuniy chaqiriq va footer'dan oldin
  const [stick, setStick] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    getConfig().then(setCfg).catch(() => setCfg(null));
  }, []);
  // qo'llanmalarni kirgan foydalanuvchi ham ochadi: «Kirish» o'rniga «Ilovaga o'tish» (effektda — hydrate bir xil)
  const [authed, setAuthed] = useState(false);
  useEffect(() => setAuthed(authMode() !== 'anon'), []);
  // analitika (admin'da ID kiritilgan bo'lsa): har ochiq sahifa — bitta ko'rish
  const metrica = cfg?.analytics?.yandexMetrica ?? null;
  useEffect(() => {
    // so'rov qatori bilan: UTM va yclid (reklama/Telegram kampaniyalari) yo'qolmasin
    trackPublicPage(metrica, `${location.origin}${path}${location.search}`);
  }, [metrica, path]);
  usePageMeta(title, description, path, t.lang);
  useReveal(root, path);
  useEffect(() => {
    const f = () => {
      const y = window.scrollY;
      setScrolled(y > 8);
      setStick(y > 640 && y + window.innerHeight < document.documentElement.scrollHeight - 1100);
    };
    f();
    window.addEventListener('scroll', f, { passive: true });
    return () => window.removeEventListener('scroll', f);
  }, []);
  // boshqa sahifadan «/#narxlar» kabi havola bilan kelinganda — bo'limga (React chizib bo'lgach)
  useEffect(() => {
    const id = decodeURIComponent(loc.hash.slice(1));
    if (!id) return;
    const timer = window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }), 60);
    return () => window.clearTimeout(timer);
  }, [loc.hash, path]);

  const bot = cfg?.botUsername || 'marrauzbot';
  // qisqa nom bo'lmasa — botning asosiy Mini App'i (?startapp): ilova bir bosishda ochiladi, chatdagi telefon so'rovisiz
  const tgStart = cfg?.miniAppShortName ? `https://t.me/${bot}/${cfg.miniAppShortName}` : `https://t.me/${bot}?startapp`;
  // qo'llab-quvvatlash username'i bo'lmasa — botning «PrepPoint jamoasiga yozish» bo'limi
  const support = cfg?.supportUsername ? `https://t.me/${cfg.supportUsername.replace(/^@/, '')}` : `https://t.me/${bot}?start=support`;
  const partner = `https://t.me/${bot}?start=markaz`;
  const pay: PayInfo = { methods: (cfg?.payMethods ?? []).filter((p) => p !== 'stars').map((p) => PROVIDER[p]), stars: !!cfg?.payMethods?.includes('stars') };
  const openLogin = useCallback(() => {
    setClicked(true);
    setLogin(true);
  }, []);
  const closeLogin = useCallback(() => {
    setLogin(false);
    setClicked(false);
    if (st.login) navTo(loc.pathname, { replace: true, state: null });
  }, [navTo, st.login, loc.pathname]);

  const go = (id: string) => (e: MouseEvent) => {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    history.replaceState(history.state, '', `#${id}`);
  };
  const homePath = t.lang === 'ru' ? '/ru' : '/';
  const homeLink = (id: string) => (home ? { href: `#${id}`, onClick: go(id) } : { href: `${homePath}#${id}` });
  const f = t.foot;

  return (
    <LangCtx.Provider value={t}>
      <div className={`lp${login ? ' lp-modal-open' : ''}`} ref={root} lang={t.lang}>
        <a className="lp-skip" href="#asosiy">{t.skip}</a>
        <header className={`lp-nav${scrolled ? ' scrolled' : ''}`}>
          <div className="lp-wrap lp-nav-in">
            <a className="lp-logo" href={homePath} aria-label={t.homeAria}>
              <Logo size={32} />
            </a>
            <nav aria-label={t.navAria}>
              {nav.map(([id, label]) =>
                id.startsWith('/') ? (
                  <a key={id} href={id} aria-current={id === path ? 'page' : undefined}>{label}</a>
                ) : (
                  <a key={id} href={`#${id}`} onClick={go(id)}>{label}</a>
                ),
              )}
            </nav>
            <div className="lp-nav-r">
              {(home || langHref) && (
                <a className="lp-lang" href={langHref ?? t.langSwitch.href} hrefLang={t.lang === 'ru' ? 'uz' : 'ru'} aria-label={t.langSwitch.aria}>{t.langSwitch.label}</a>
              )}
              {authed ? (
                <a className="lp-btn ink lp-btn-sm" href="/">{t.toApp}</a>
              ) : (
                <button type="button" className="lp-btn ghost lp-btn-sm" onClick={openLogin}>{t.login}</button>
              )}
            </div>
          </div>
        </header>

        <main id="asosiy">{children({ cfg, bot, tgStart, support, partner, pay, openLogin, reduced, go, authed })}</main>

        <footer className="lp-foot">
          <div className={`lp-wrap lp-foot-in${f.exams ? ' five' : ' four'}`}>
            <div className="lp-foot-brand">
              <Logo size={28} />
              <p>{f.brand}</p>
            </div>
            <nav aria-label={f.product}>
              <b>{f.product}</b>
              {f.productLinks.map(([id, label]) => (
                <a key={id} {...homeLink(id)}>{label}</a>
              ))}
            </nav>
            {f.exams && (
              <nav aria-label={f.exams}>
                <b>{f.exams}</b>
                <a href="/sat">SAT</a>
                <a href="/ielts">IELTS</a>
                <a href="/cefr">CEFR Multilevel</a>
              </nav>
            )}
            <nav aria-label={f.useful}>
              <b>{f.useful}</b>
              {f.usefulLinks.map(([href, label]) => (
                <a key={href} href={href}>{label}</a>
              ))}
            </nav>
            <nav aria-label={f.contact}>
              <b>{f.contact}</b>
              <a href={`https://t.me/${bot}`} target="_blank" rel="noopener noreferrer">{f.bot}</a>
              <a href={support} target="_blank" rel="noopener noreferrer">{f.support}</a>
              <a {...homeLink('markazlar')}>{f.centers}</a>
            </nav>
            <nav aria-label={f.docs}>
              <b>{f.docs}</b>
              <a href="/legal/offer">{f.offer}</a>
              <a href="/legal/privacy">{f.privacy}</a>
            </nav>
          </div>
          <div className="lp-wrap lp-foot-bot">
            <small>© {new Date().getFullYear()} PrepPoint</small>
            <small>{f.tm}</small>
          </div>
        </footer>

        <div className={`lp-sticky${stick && !login ? ' on' : ''}`} aria-hidden={!stick || undefined}>
          <a className="lp-btn ink" href={tgStart} target="_blank" rel="noopener noreferrer" tabIndex={stick ? undefined : -1}><TgIcon />{t.sticky}</a>
        </div>

        {login && <WebLoginDialog next={next} onClose={closeLogin} openBot={clicked} t={t.dialog} />}
      </div>
    </LangCtx.Provider>
  );
}

// ── umumiy bo'limlar ──

export function Pricing({ cfg, pay, onLogin }: { cfg: AppConfig | null; pay: PayInfo; onLogin: () => void }) {
  const all = useT();
  const t = all.pricing;
  const [yearly, setYearly] = useState(false);
  const soon = (['tutor', 'writing', 'speaking'] as const).filter((k) => aiOff(cfg, k)).map((k) => all.aiNames[k]);
  const m = cfg?.plansUzs?.pro.monthly ?? 0;
  const y = cfg?.plansUzs?.pro.yearly ?? 0;
  const saving = m && y ? Math.max(0, Math.round((1 - y / ((m * 365) / 30)) * 100)) : 0;
  return (
    <section id="narxlar" className="lp-sec lp-wrap" aria-labelledby="lp-price-t">
      <SecHead id="lp-price-t" kicker={t.kicker} title={t.title}>{t.p}</SecHead>
      <div className="lp-price">
        <article className="lp-plan-c lp-rv" data-rv="left">
          <b className="lp-plan-n">{t.freeName}</b>
          <div className="lp-p">{t.freePrice}</div>
          <small className="lp-p-sub">{t.freeSub}</small>
          <ul>{t.freeList.map((x) => <li key={x}>{x}</li>)}</ul>
          <button type="button" className="lp-btn ghost2" onClick={onLogin}>{t.freeCta}</button>
        </article>
        <article className="lp-plan-c pro lp-rv" data-rv="right">
          <div className="lp-plan-top">
            <b className="lp-plan-n">PrepPoint Pro</b>
            <div className="lp-seg" role="group" aria-label={t.segAria}>
              <button type="button" aria-pressed={!yearly} className={!yearly ? 'on' : ''} onClick={() => setYearly(false)}>{t.seg[0]}</button>
              <button type="button" aria-pressed={yearly} className={yearly ? 'on' : ''} onClick={() => setYearly(true)}>{t.seg[1]}</button>
            </div>
          </div>
          <div className="lp-p" aria-live="polite">
            {cfg && m ? `${fmt(yearly ? y : m)} ${t.sum}` : '…'}
            <small> / {yearly ? t.per[1] : t.per[0]}</small>
          </div>
          <small className="lp-p-sub">{yearly ? t.year(saving) : t.month}</small>
          <ul>{t.proList.map((x) => <li key={x}>{x}</li>)}</ul>
          {soon.length > 0 && <p className="lp-p-soon">{t.soonLine(soon)}</p>}
          <button type="button" className="lp-btn lime" onClick={onLogin}>{t.proCta}</button>
        </article>
      </div>
      <p className="lp-price-note">
        {t.note(pay)}
        <a href="/legal/offer">{t.offer}</a>
        {t.noteEnd}
      </p>
    </section>
  );
}

export function Faq({ items, kicker, title }: { items: [string, string][]; kicker: string; title: string }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="savollar" className="lp-sec lp-wrap lp-faq-sec" aria-labelledby="lp-faq-t">
      <SecHead id="lp-faq-t" kicker={kicker} title={title} />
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

export function FinalCta({ title, p, tgStart, onLogin }: { title: string; p: string; tgStart: string; onLogin: () => void }) {
  const t = useT().hero;
  return (
    <section className="lp-sec lp-wrap" aria-labelledby="lp-final-t">
      <div className="lp-final lp-rv" data-rv="zoom">
        <div className="lp-final-shapes" aria-hidden="true">
          <i className="a" />
          <i className="b" />
          <i className="c" />
        </div>
        <LogoMark size={56} light />
        <h2 id="lp-final-t">{title}</h2>
        <p>{p}</p>
        <div className="lp-cta">
          <a className="lp-btn lime" href={tgStart} target="_blank" rel="noopener noreferrer"><TgIcon />{t.tg}</a>
          <button type="button" className="lp-btn ghost" onClick={onLogin}>{t.browser}</button>
        </div>
      </div>
    </section>
  );
}
