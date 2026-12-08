/**
 * Ochiq kontent sahifalari (alohida lazy bo'lak — landing ochganlar maqolalarni yuklamaydi):
 *   /qollanma, /ru/guide                 — qo'llanmalar ro'yxati
 *   /qollanma/:slug, /ru/guide/:slug     — maqola (content/guides)
 *   /kalkulyator/:id, /ru/kalkulyator/:id — bepul kalkulyator (screens/tools)
 *   boshqa noma'lum manzil               — «Sahifa topilmadi» (nginx bunday manzilga 404 beradi)
 * Build vaqtida prerender.tsx shu komponentni HTML'ga chizadi, brauzer hydrate qiladi — birinchi chizish
 * deterministik bo'lishi kerak (window, vaqt yoki localStorage'ga render ichida tayanmang).
 */
import { Fragment, type ComponentType, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { RU, UZ } from '../landing/copy';
import { FinalCta, LandingShell, type Shell } from '../landing/shell';
import { TgIcon } from '../WebLogin';
import { HUB_META, getGuide, guidePath, guidesOf, hubPath } from '../../content/guides';
import { TOOLS, getTool, toolPath } from '../../content/tools';
import type { Guide, GuideBlock, GuideExam, GuideLang, ToolMeta } from '../../content/types';
import { IeltsBandTool } from '../tools/IeltsBandTool';
import { SatScoreTool } from '../tools/SatScoreTool';
import { CefrScoreTool } from '../tools/CefrScoreTool';

const TOOL_UI: Record<ToolMeta['id'], ComponentType<{ lang: GuideLang }>> = {
  'ielts-band': IeltsBandTool,
  'sat-ball': SatScoreTool,
  'cefr-ball': CefrScoreTool,
};

const MONTHS: Record<GuideLang, string[]> = {
  uz: ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'],
  ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
};

const G = {
  uz: {
    home: 'Bosh sahifa',
    hub: "Qo'llanmalar",
    crumbs: "Sahifa yo'li",
    hubTitle: "SAT, IELTS va CEFR Multilevel bo'yicha qo'llanmalar",
    hubLead: "Imtihon formati, ball tizimi va tayyorgarlik rejasi — sodda tilda, rasmiy manbalar asosida. Natijangizni bepul kalkulyatorlarda hisoblang.",
    tools: 'Bepul kalkulyatorlar',
    toolsSub: "Ro'yxatdan o'tmasdan, darhol natija",
    updated: 'Yangilangan',
    date: (d: number, m: string, y: number) => `${d}-${m}, ${y}`,
    read: (n: number) => `${n} daqiqa o'qish`,
    toc: 'Mundarija',
    faq: "Ko'p so'raladigan savollar",
    related: "Yana o'qing",
    tip: 'Maslahat',
    ctaTitle: 'Darajangizni bepul bilib oling',
    ctaP: "25–30 daqiqalik daraja testi: kuchli va zaif mavzular, taxminiy ball va birinchi hafta rejasi.",
    ctaBtn: 'Bepul testni boshlash',
    ctaApp: "Ilovaga o'tish",
    ctaTg: "Telegram'da ochish",
    open: 'Ochish',
    exam: { sat: 'SAT', ielts: 'IELTS', cefr: 'CEFR Multilevel', all: 'Ingliz tili' } as Record<string, string>,
    nfTitle: 'Sahifa topilmadi',
    nfP: "Bu manzilda sahifa yo'q yoki u ko'chirilgan. Bosh sahifaga qayting yoki qo'llanmalarni ko'ring.",
    nfHome: 'Bosh sahifa',
    examPage: (e: string) => `${e}'ga tayyorgarlik`,
  },
  ru: {
    home: 'Главная',
    hub: 'Гайды',
    crumbs: 'Навигация',
    hubTitle: 'Гайды по SAT, IELTS и CEFR Multilevel',
    hubLead: 'Формат экзамена, система баллов и план подготовки — простым языком, по официальным источникам. Посчитайте свой результат в бесплатных калькуляторах.',
    tools: 'Бесплатные калькуляторы',
    toolsSub: 'Без регистрации, результат сразу',
    updated: 'Обновлено',
    date: (d: number, m: string, y: number) => `${d} ${m} ${y}`,
    read: (n: number) => `${n} мин чтения`,
    toc: 'Содержание',
    faq: 'Частые вопросы',
    related: 'Читайте также',
    tip: 'Совет',
    ctaTitle: 'Узнайте свой уровень бесплатно',
    ctaP: 'Тест уровня за 25–30 минут: сильные и слабые темы, примерный балл и план на первую неделю.',
    ctaBtn: 'Начать бесплатный тест',
    ctaApp: 'Открыть приложение',
    ctaTg: 'Открыть в Telegram',
    open: 'Открыть',
    exam: { sat: 'SAT', ielts: 'IELTS', cefr: 'CEFR Multilevel', all: 'Английский' } as Record<string, string>,
    nfTitle: 'Страница не найдена',
    nfP: 'По этому адресу страницы нет или она переехала. Вернитесь на главную или посмотрите гайды.',
    nfHome: 'На главную',
    examPage: (e: string) => `Подготовка к ${e}`,
  },
};

const NAV: Record<GuideLang, [string, string][]> = {
  uz: [
    ['/qollanma', "Qo'llanmalar"],
    ['/kalkulyator/ielts-band', 'Kalkulyatorlar'],
    ['/sat', 'SAT'],
    ['/ielts', 'IELTS'],
    ['/cefr', 'CEFR'],
  ],
  ru: [
    ['/ru/guide', 'Гайды'],
    ['/ru/kalkulyator/ielts-band', 'Калькуляторы'],
    ['/ru', 'PrepPoint'],
  ],
};

const examKey = (e: GuideExam) => e ?? 'all';
const homeOf = (lang: GuideLang) => (lang === 'ru' ? '/ru' : '/');

/** `**qalin**` → <b>. */
function rich(text: string): ReactNode {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  return parts.length === 1 ? text : parts.map((p, i) => (i % 2 ? <b key={i}>{p}</b> : <Fragment key={i}>{p}</Fragment>));
}

function formatDate(lang: GuideLang, iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return G[lang].date(d, MONTHS[lang][m - 1], y);
}

function wordsOf(g: Guide): number {
  const txt: string[] = [g.lead];
  for (const b of g.blocks) {
    if ('text' in b) txt.push(b.text);
    if ('items' in b) txt.push(...b.items);
    if (b.t === 'table') txt.push(...b.rows.flat());
  }
  for (const [q, a] of g.faq) txt.push(q, a);
  return txt.join(' ').split(/\s+/).filter(Boolean).length;
}

function Crumbs({ lang, items }: { lang: GuideLang; items: [string, string | null][] }) {
  return (
    <nav className="gd-crumbs" aria-label={G[lang].crumbs}>
      <ol>
        {items.map(([label, href]) => (
          <li key={label}>{href ? <a href={href}>{label}</a> : <span aria-current="page">{label}</span>}</li>
        ))}
      </ol>
    </nav>
  );
}

function CtaCard({ lang, s, compact }: { lang: GuideLang; s: Shell; compact?: boolean }) {
  const t = G[lang];
  return (
    <div className={`gd-cta${compact ? ' compact' : ''}`}>
      <b className="gd-cta-t">{t.ctaTitle}</b>
      <p>{t.ctaP}</p>
      <div className="gd-cta-b">
        {s.authed ? (
          <a className="lp-btn lime" href="/">{t.ctaApp}</a>
        ) : (
          <button type="button" className="lp-btn lime" onClick={s.openLogin}>{t.ctaBtn}</button>
        )}
        <a className="lp-btn ghost" href={s.tgStart} target="_blank" rel="noopener noreferrer"><TgIcon />{t.ctaTg}</a>
      </div>
    </div>
  );
}

function Block({ b, lang, s, id }: { b: GuideBlock; lang: GuideLang; s: Shell; id: string }) {
  switch (b.t) {
    case 'h2':
      return <h2 id={id}>{b.text}</h2>;
    case 'h3':
      return <h3>{b.text}</h3>;
    case 'p':
      return <p>{rich(b.text)}</p>;
    case 'ul':
      return <ul>{b.items.map((x) => <li key={x}>{rich(x)}</li>)}</ul>;
    case 'ol':
      return <ol>{b.items.map((x) => <li key={x}>{rich(x)}</li>)}</ol>;
    case 'table':
      return (
        <div className="gd-table" role="region" aria-label={b.head.join(', ')} tabIndex={0}>
          <table>
            <thead>
              <tr>{b.head.map((h) => <th key={h} scope="col">{h}</th>)}</tr>
            </thead>
            <tbody>
              {b.rows.map((r, i) => (
                <tr key={i}>{r.map((c, j) => (j === 0 ? <th key={j} scope="row">{rich(c)}</th> : <td key={j}>{rich(c)}</td>))}</tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'tip':
      return (
        <aside className="gd-tip">
          <b>{G[lang].tip}</b>
          <p>{rich(b.text)}</p>
        </aside>
      );
    case 'cta':
      return <CtaCard lang={lang} s={s} />;
  }
}

function ToolLinks({ lang, exclude }: { lang: GuideLang; exclude?: string }) {
  const t = G[lang];
  const list = TOOLS.filter((x) => x.lang === lang && x.id !== exclude);
  return (
    <div className="gd-cards">
      {list.map((x) => (
        <a key={x.id} className={`gd-card tool ${x.exam}`} href={toolPath(x)}>
          <span className="gd-tag">{t.exam[x.exam]}</span>
          <b>{x.h1}</b>
          <small>{x.lead}</small>
        </a>
      ))}
    </div>
  );
}

function GuideCard({ g }: { g: Guide }) {
  return (
    <a className="gd-card" href={guidePath(g)}>
      <span className={`gd-tag ${examKey(g.exam)}`}>{G[g.lang].exam[examKey(g.exam)]}</span>
      <b>{g.h1}</b>
      <small>{g.description}</small>
    </a>
  );
}

function GuidePage({ g }: { g: Guide }) {
  const lang = g.lang;
  const t = G[lang];
  const copy = lang === 'ru' ? RU : UZ;
  const path = guidePath(g);
  const h2s = g.blocks.map((b, i) => (b.t === 'h2' ? { id: `b${i}`, text: b.text } : null)).filter((x): x is { id: string; text: string } => !!x);
  const related = g.related.map((slug) => getGuide(lang, slug)).filter((x): x is Guide => !!x);
  const tool = g.exam ? TOOLS.find((x) => x.lang === lang && x.exam === g.exam) : undefined;
  const altPath = g.alt ? guidePath({ lang: lang === 'ru' ? 'uz' : 'ru', slug: g.alt }) : undefined;
  return (
    <LandingShell t={copy} path={path} description={g.description} home={false} nav={NAV[lang]} title={g.title} langHref={altPath}>
      {(s) => (
        <>
          <div className="gd lp-wrap">
            <Crumbs lang={lang} items={[[t.home, homeOf(lang)], [t.hub, hubPath(lang)], [g.h1, null]]} />
            <header className="gd-head">
              <span className={`gd-tag ${examKey(g.exam)}`}>{t.exam[examKey(g.exam)]}</span>
              <h1 id="lp-h1">{g.h1}</h1>
              <p className="gd-lead">{rich(g.lead)}</p>
              <p className="gd-meta">
                {t.updated}: <time dateTime={g.updated}>{formatDate(lang, g.updated)}</time> · {t.read(Math.max(2, Math.round(wordsOf(g) / 180)))}
              </p>
            </header>
            <div className="gd-grid">
              <article className="gd-body">
                {g.blocks.map((b, i) => <Block key={i} b={b} lang={lang} s={s} id={`b${i}`} />)}
                {g.faq.length > 0 && (
                  <section className="gd-faq" aria-labelledby="gd-faq-t">
                    <h2 id="gd-faq-t">{t.faq}</h2>
                    {g.faq.map(([q, a]) => (
                      <div key={q} className="gd-qa">
                        <h3>{q}</h3>
                        <p>{rich(a)}</p>
                      </div>
                    ))}
                  </section>
                )}
              </article>
              <aside className="gd-side">
                {h2s.length > 2 && (
                  <nav className="gd-toc" aria-label={t.toc}>
                    <b>{t.toc}</b>
                    <ol>{h2s.map((h) => <li key={h.id}><a href={`#${h.id}`}>{h.text}</a></li>)}</ol>
                  </nav>
                )}
                {tool && (
                  <a className={`gd-card tool ${tool.exam}`} href={toolPath(tool)}>
                    <span className="gd-tag">{t.tools}</span>
                    <b>{tool.h1}</b>
                    <small>{tool.lead}</small>
                  </a>
                )}
              </aside>
            </div>
            {related.length > 0 && (
              <section className="gd-rel" aria-labelledby="gd-rel-t">
                <h2 id="gd-rel-t">{t.related}</h2>
                <div className="gd-cards">{related.map((r) => <GuideCard key={r.slug} g={r} />)}</div>
              </section>
            )}
          </div>
          <FinalCta title={copy.final.title} p={copy.final.p} tgStart={s.tgStart} onLogin={s.openLogin} />
        </>
      )}
    </LandingShell>
  );
}

function ToolPage({ tool }: { tool: ToolMeta }) {
  const lang = tool.lang;
  const t = G[lang];
  const copy = lang === 'ru' ? RU : UZ;
  const Ui = TOOL_UI[tool.id];
  const guides = guidesOf(lang).filter((g) => g.exam === tool.exam).slice(0, 4);
  const alt = getTool(lang === 'ru' ? 'uz' : 'ru', tool.id);
  return (
    <LandingShell t={copy} path={toolPath(tool)} description={tool.description} home={false} nav={NAV[lang]} title={tool.title} langHref={alt ? toolPath(alt) : undefined}>
      {(s) => (
        <>
          <div className="gd lp-wrap">
            <Crumbs lang={lang} items={[[t.home, homeOf(lang)], [t.hub, hubPath(lang)], [tool.h1, null]]} />
            <header className="gd-head">
              <span className={`gd-tag ${tool.exam}`}>{t.tools}</span>
              <h1 id="lp-h1">{tool.h1}</h1>
              <p className="gd-lead">{tool.lead}</p>
            </header>
            <div className="gd-tool">
              <Ui lang={lang} />
            </div>
            <CtaCard lang={lang} s={s} />
            {guides.length > 0 && (
              <section className="gd-rel" aria-labelledby="gd-rel-t">
                <h2 id="gd-rel-t">{t.related}</h2>
                <div className="gd-cards">{guides.map((g) => <GuideCard key={g.slug} g={g} />)}</div>
              </section>
            )}
            <section className="gd-rel" aria-labelledby="gd-tools-t">
              <h2 id="gd-tools-t">{t.tools}</h2>
              <ToolLinks lang={lang} exclude={tool.id} />
            </section>
          </div>
        </>
      )}
    </LandingShell>
  );
}

const HUB_ORDER: GuideExam[] = ['ielts', 'sat', 'cefr', null];

function GuideHub({ lang }: { lang: GuideLang }) {
  const t = G[lang];
  const copy = lang === 'ru' ? RU : UZ;
  const all = guidesOf(lang);
  const meta = HUB_META[lang];
  return (
    <LandingShell t={copy} path={hubPath(lang)} description={meta.description} home={false} nav={NAV[lang]} title={meta.title} langHref={hubPath(lang === 'ru' ? 'uz' : 'ru')}>
      {(s) => (
        <>
          <div className="gd lp-wrap">
            <Crumbs lang={lang} items={[[t.home, homeOf(lang)], [t.hub, null]]} />
            <header className="gd-head">
              <h1 id="lp-h1">{t.hubTitle}</h1>
              <p className="gd-lead">{t.hubLead}</p>
            </header>
            <section className="gd-rel first" aria-labelledby="gd-tools-t">
              <h2 id="gd-tools-t">{t.tools}</h2>
              <p className="gd-sub">{t.toolsSub}</p>
              <ToolLinks lang={lang} />
            </section>
            {HUB_ORDER.map((ex) => {
              const list = all.filter((g) => g.exam === ex);
              if (!list.length) return null;
              const id = `gd-h-${examKey(ex)}`;
              return (
                <section key={id} className="gd-rel" aria-labelledby={id}>
                  <h2 id={id}>{t.exam[examKey(ex)]}</h2>
                  {ex && lang === 'uz' && <a className="gd-more" href={`/${ex}`}>{t.examPage(t.exam[ex])} →</a>}
                  <div className="gd-cards">{list.map((g) => <GuideCard key={g.slug} g={g} />)}</div>
                </section>
              );
            })}
            <CtaCard lang={lang} s={s} />
          </div>
        </>
      )}
    </LandingShell>
  );
}


export function NotFound({ lang }: { lang: GuideLang }) {
  const t = G[lang];
  const copy = lang === 'ru' ? RU : UZ;
  return (
    <LandingShell t={copy} path={lang === 'ru' ? '/ru' : '/'} description={t.nfP} home={false} nav={NAV[lang]} title={`${t.nfTitle} — PrepPoint`}>
      {() => (
        <div className="gd lp-wrap gd-nf">
          <span className="gd-code" aria-hidden="true">404</span>
          <h1 id="lp-h1">{t.nfTitle}</h1>
          <p className="gd-lead">{t.nfP}</p>
          <div className="gd-cta-b">
            <a className="lp-btn ink" href={homeOf(lang)}>{t.nfHome}</a>
            <a className="lp-btn ghost" href={hubPath(lang)}>{t.hub}</a>
          </div>
        </div>
      )}
    </LandingShell>
  );
}

/** Manzil bo'yicha sahifa (prerender ham shuni chaqiradi). */
export function GuideRoute({ pathname }: { pathname: string }) {
  const p = pathname.replace(/\/+$/, '') || '/';
  const lang: GuideLang = p === '/ru' || p.startsWith('/ru/') ? 'ru' : 'uz';
  const hub = hubPath(lang);
  const toolBase = lang === 'ru' ? '/ru/kalkulyator/' : '/kalkulyator/';
  if (p === hub) return <GuideHub lang={lang} />;
  if (p.startsWith(`${hub}/`)) {
    const g = getGuide(lang, p.slice(hub.length + 1));
    if (g) return <GuidePage g={g} />;
  }
  if (p.startsWith(toolBase)) {
    const tool = getTool(lang, p.slice(toolBase.length));
    if (tool) return <ToolPage tool={tool} />;
  }
  return <NotFound lang={lang} />;
}

export default function GuidesPublic() {
  const loc = useLocation();
  return <GuideRoute pathname={loc.pathname} />;
}
