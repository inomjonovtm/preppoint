/**
 * Build vaqtida (vite.config.ts va prerender.tsx): hamma ochiq yo'llar — sahifa meta-ma'lumoti, JSON-LD, til
 * versiyalari (hreflang) va sitemap ma'lumoti. Brauzer bundle'i buni import QILMAYDI (maqolalar matni katta).
 */
import { ORIGIN, ROUTE_META, type RouteMeta } from './seo';
import { GUIDES, HUB_META, guidePath, hubPath } from './content/guides';
import { TOOLS, toolPath } from './content/tools';
import type { Guide, GuideLang, ToolMeta } from './content/types';

export interface FullMeta extends RouteMeta {
  /** Til versiyalari: { uz: '/…', ru: '/ru/…' } — hreflang va sitemap'dagi xhtml:link. */
  alternates?: Partial<Record<GuideLang, string>>;
  /** index.html'dagi @graph'ga qo'shiladigan JSON-LD tugunlari. */
  jsonLd?: Record<string, unknown>[];
  ogType?: 'website' | 'article';
  /** sitemap <lastmod> (YYYY-MM-DD). */
  lastmod?: string;
  /** sitemap <priority>. */
  priority?: number;
  /** Build'da HTML'ga chiziladimi (prerender.tsx). */
  prerender?: boolean;
}

const ORG = { '@id': `${ORIGIN}/#org` };
const HOME_NAME: Record<GuideLang, string> = { uz: 'Bosh sahifa', ru: 'Главная' };
const HUB_NAME: Record<GuideLang, string> = { uz: "Qo'llanmalar", ru: 'Гайды' };
const homeOf = (lang: GuideLang) => (lang === 'ru' ? '/ru' : '/');

function breadcrumb(lang: GuideLang, tail: [string, string][]): Record<string, unknown> {
  const items: [string, string][] = [[HOME_NAME[lang], homeOf(lang)], ...tail];
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${ORIGIN}${path}` })),
  };
}

function guideMeta(g: Guide): FullMeta {
  const path = guidePath(g);
  const url = `${ORIGIN}${path}`;
  const otherLang: GuideLang = g.lang === 'ru' ? 'uz' : 'ru';
  const alt = g.alt && GUIDES.some((x) => x.lang === otherLang && x.slug === g.alt) ? guidePath({ lang: otherLang, slug: g.alt }) : undefined;
  const jsonLd: Record<string, unknown>[] = [
    {
      '@type': 'Article',
      '@id': `${url}#article`,
      headline: g.h1,
      description: g.description,
      inLanguage: g.lang,
      datePublished: g.updated,
      dateModified: g.updated,
      author: ORG,
      publisher: ORG,
      mainEntityOfPage: url,
      image: `${ORIGIN}/og.png`,
    },
    breadcrumb(g.lang, [[HUB_NAME[g.lang], hubPath(g.lang)], [g.h1, path]]),
  ];
  if (g.faq.length)
    jsonLd.push({
      '@type': 'FAQPage',
      inLanguage: g.lang,
      mainEntity: g.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a.replace(/\*\*/g, '') } })),
    });
  return {
    title: g.title,
    description: g.description,
    lang: g.lang,
    alternates: alt ? { [g.lang]: path, [otherLang]: alt } : undefined,
    jsonLd,
    ogType: 'article',
    lastmod: g.updated,
    priority: 0.7,
    prerender: true,
  };
}

function toolMeta(t: ToolMeta): FullMeta {
  const path = toolPath(t);
  const other = TOOLS.find((x) => x.id === t.id && x.lang !== t.lang);
  return {
    title: t.title,
    description: t.description,
    lang: t.lang,
    alternates: other ? { [t.lang]: path, [other.lang]: toolPath(other) } : undefined,
    jsonLd: [
      {
        '@type': 'WebApplication',
        name: t.h1,
        description: t.description,
        url: `${ORIGIN}${path}`,
        inLanguage: t.lang,
        applicationCategory: 'EducationalApplication',
        operatingSystem: 'Any',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'UZS' },
        publisher: ORG,
      },
      breadcrumb(t.lang, [[HUB_NAME[t.lang], hubPath(t.lang)], [t.h1, path]]),
    ],
    priority: 0.8,
    prerender: true,
  };
}

function hubMeta(lang: GuideLang): FullMeta {
  const path = hubPath(lang);
  return {
    ...HUB_META[lang],
    lang,
    alternates: { uz: hubPath('uz'), ru: hubPath('ru') },
    jsonLd: [
      {
        '@type': 'CollectionPage',
        name: HUB_META[lang].title,
        description: HUB_META[lang].description,
        url: `${ORIGIN}${path}`,
        inLanguage: lang,
        hasPart: GUIDES.filter((g) => g.lang === lang).map((g) => ({ '@type': 'Article', headline: g.h1, url: `${ORIGIN}${guidePath(g)}` })),
      },
      breadcrumb(lang, [[HUB_NAME[lang], path]]),
    ],
    lastmod: GUIDES.filter((g) => g.lang === lang).reduce((m, g) => (g.updated > m ? g.updated : m), '2026-12-08'),
    priority: 0.8,
    prerender: true,
  };
}

/** Hamma ochiq yo'llar (tartib — sitemap tartibi). */
export function allRoutes(): Record<string, FullMeta> {
  const out: Record<string, FullMeta> = {};
  for (const [path, meta] of Object.entries(ROUTE_META)) {
    const legal = path.startsWith('/legal/');
    out[path] = {
      ...meta,
      alternates: meta.home ? { uz: '/', ru: '/ru' } : undefined,
      priority: path === '/' ? 1 : legal ? 0.3 : 0.9,
      prerender: !legal,
    };
  }
  for (const lang of ['uz', 'ru'] as const) {
    out[hubPath(lang)] = hubMeta(lang);
    for (const t of TOOLS.filter((x) => x.lang === lang)) out[toolPath(t)] = toolMeta(t);
    for (const g of GUIDES.filter((x) => x.lang === lang)) out[guidePath(g)] = guideMeta(g);
  }
  return out;
}

const xmlEsc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** sitemap.xml (hreflang bilan). */
export function sitemapXml(routes: Record<string, FullMeta>): string {
  const urls = Object.entries(routes).map(([path, m]) => {
    const lines = [`    <loc>${xmlEsc(ORIGIN + path)}</loc>`];
    if (m.lastmod) lines.push(`    <lastmod>${m.lastmod}</lastmod>`);
    if (m.alternates) {
      for (const [lang, href] of Object.entries(m.alternates)) lines.push(`    <xhtml:link rel="alternate" hreflang="${lang}" href="${xmlEsc(ORIGIN + href)}" />`);
      const def = m.alternates.uz ?? m.alternates.ru;
      if (def) lines.push(`    <xhtml:link rel="alternate" hreflang="x-default" href="${xmlEsc(ORIGIN + def)}" />`);
    }
    if (m.priority !== undefined) lines.push(`    <priority>${m.priority.toFixed(1)}</priority>`);
    return `  <url>\n${lines.join('\n')}\n  </url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;
}
