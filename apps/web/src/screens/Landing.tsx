import type { ReactNode } from 'react';
import type { AppConfig } from '@marra/shared';
import { Nur } from '../components/nur';
import { ROUTE_META } from '../seo';
import { TgIcon } from './WebLogin';
import { RU, UZ, type Lang } from './landing/copy';
import { SmartDemo } from './landing/SmartDemo';
import { FinalCta, Faq, LandingShell, Pricing, SecHead, Soon, aiOff, useT, type V } from './landing/shell';

/**
 * PrepPoint bosh sahifasi (brauzerda, kirmagan foydalanuvchi): `/` — o'zbekcha, `/ru` — ruscha.
 * «Qalam» (docs/DESIGN.md): hero'da javoblar varag'i — bosib yechsa bo'ladigan smart mashq (landing/SmartDemo.tsx),
 * keyin uch qadam (doirachalar qatori), moslashuv (to'g'ri chiziqli reja), imtihonlar, narxlar, savollar va
 * yakuniy chaqiriq. Matnlar — landing/copy.ts, uslub — landing.css.
 */
export function Landing({ lang = 'uz' }: { lang?: Lang }) {
  const t = lang === 'ru' ? RU : UZ;
  const meta = ROUTE_META[lang === 'ru' ? '/ru' : '/'];
  return (
    <LandingShell t={t} path={lang === 'ru' ? '/ru' : '/'} description={meta.description} home nav={t.nav} title={meta.title}>
      {(s) => (
        <>
          <Hero tgStart={s.tgStart} onLogin={s.openLogin} reduced={s.reduced} />
          <Steps />
          <Adapt cfg={s.cfg} />
          <Exams />
          <Pricing cfg={s.cfg} pay={s.pay} onLogin={s.openLogin} />
          <Faq title={t.faq.title} items={t.faq.items({ ...s.pay, bot: s.bot })} />
          <FinalCta title={t.final.title} p={t.final.p} tgStart={s.tgStart} onLogin={s.openLogin} />
        </>
      )}
    </LandingShell>
  );
}

// ── Hero: chapda sarlavha, o'ngda javoblar varag'i (jonli smart mashq) ──

function Hero({ tgStart, onLogin, reduced }: { tgStart: string; onLogin: () => void; reduced: boolean }) {
  const t = useT().hero;
  const [before, marked, after] = t.head;
  return (
    <section className="lp-hero lp-home-hero lp-wrap" aria-labelledby="lp-h1">
      <div className="lp-hero-copy">
        <h1 id="lp-h1" className="lp-h1 ld" style={{ '--d': '0.04s' } as V}>
          {before}
          <span className="lp-hl">{marked}</span>
          {after}
        </h1>
        <p className="lp-lead ld" style={{ '--d': '0.12s' } as V}>{t.lead}</p>
        <div className="lp-cta ld" style={{ '--d': '0.2s' } as V}>
          <a className="btn btn-primary" href={tgStart} target="_blank" rel="noopener noreferrer"><TgIcon />{t.tg}</a>
          <button type="button" className="btn btn-outline" onClick={onLogin}>{t.browser}</button>
        </div>
        <p className="lp-small ld" style={{ '--d': '0.26s' } as V}>{t.small}</p>
      </div>
      <SmartDemo onStart={onLogin} reduced={reduced} />
    </section>
  );
}

// ── Qanday ishlaydi: uch qadam — javoblar varag'idagi doirachalar qatori (haqiqiy ketma-ketlik) ──

function Steps() {
  const t = useT().steps;
  return (
    <section id="qanday" className="lp-sec lp-wrap" aria-labelledby="lp-steps-t">
      <SecHead id="lp-steps-t" title={t.title} />
      <ol className="lp-steps">
        {t.items.map(([h, p], i) => (
          <li key={h}>
            <span className={`lp-step-n${i === 0 ? ' on' : ''}`} aria-hidden="true">{i + 1}</span>
            <h3>{h}</h3>
            <p>{p}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

// ── Nima sizga moslashadi: bugundan imtihon kunigacha — bitta chiziq, har bekat doiracha ──

function Stop({ cls, node, text, badge, children }: { cls?: string; node: ReactNode; text: [string, string]; badge?: ReactNode; children?: ReactNode }) {
  return (
    <li className={`lp-stop${cls ? ` ${cls}` : ''}`}>
      <span className="lp-node" aria-hidden="true">{node}</span>
      <div className="lp-stop-t">
        <h3>{text[0]}{badge}</h3>
        <p>{text[1]}</p>
        {children}
      </div>
    </li>
  );
}

const Glyph = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

const SRS_DAYS = [1, 3, 7, 14, 30];

function Adapt({ cfg }: { cfg: AppConfig | null }) {
  const t = useT().adapt;
  return (
    <section id="imkoniyatlar" className="lp-sec lp-wrap lp-adapt" aria-labelledby="lp-adapt-t">
      <SecHead id="lp-adapt-t" title={t.title}>{t.p}</SecHead>
      <ul className="lp-path">
        <Stop cls="today" node={<b>{t.today}</b>} text={t.smart}>
          {/* mavzu o'zlashtirishi «oldin → keyin» — namuna raqamlar */}
          <div className="lp-mast" role="img" aria-label={`${t.mastery}: 54% → 71% (${t.sample})`}>
            <div className="lp-mast-h">
              <span>{t.mastery}</span>
              <b>54% → 71%</b>
            </div>
            <div className="lp-mast-bar"><i /><u /></div>
            <small>{t.sample}</small>
          </div>
        </Stop>
        <Stop cls="eraser" node={<Glyph d="M2.1 4.8v5.4h5.4M4.36 14.7a8.1 8.1 0 1 0 1.92-8.42L2.1 10.2" />} text={t.mistakes}>
          <div className="lp-srs" aria-hidden="true">
            {SRS_DAYS.map((d, i) => (
              <span key={d}><i className={i === 0 ? 'on' : undefined} />{d}</span>
            ))}
            <em>{t.days}</em>
          </div>
        </Stop>
        <Stop cls="nur" node={<Nur size={52} />} text={t.nur} badge={aiOff(cfg, 'tutor') ? <Soon /> : undefined} />
        <Stop node={<Glyph d="M4 20l1.2-4.2L16.6 4.4a2 2 0 0 1 2.9 0l.1.1a2 2 0 0 1 0 2.9L8.2 18.8 4 20z" />} text={t.graded} badge={aiOff(cfg, 'writing') || aiOff(cfg, 'speaking') ? <Soon /> : undefined} />
        <Stop cls="mock" node={<b>Mock</b>} text={t.mock} />
        <Stop cls="flag" node={<Glyph d="M6 21V4h11.5l-2.6 4 2.6 4H6" />} text={t.exam} />
      </ul>
    </section>
  );
}

// ── Imtihonlar: uchta varaq — nom, shkala katta raqamda ──

function Exams() {
  const t = useT().exams;
  return (
    <section id="imtihonlar" className="lp-sec lp-wrap" aria-labelledby="lp-exams-t">
      <SecHead id="lp-exams-t" title={t.title} />
      <div className="lp-exams">
        {t.items.map(([c, name, scale, sub, href, more]) => (
          <a key={c} className={`lp-exam ${c}`} href={href}>
            <span className="lp-exam-n"><i aria-hidden="true" />{name}</span>
            <b className="lp-exam-s">{scale}</b>
            <span className="lp-exam-d">{sub}</span>
            <u>{more}</u>
          </a>
        ))}
      </div>
    </section>
  );
}
