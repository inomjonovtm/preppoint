import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { renderRoute } from '../src/seoRender';
import { allRoutes, sitemapXml } from '../src/seoRoutes';

const ROUTE_META = allRoutes();

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const ld = (h: string) => JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(h)![1]) as { '@graph': { '@type': string }[] };

describe("har yo'l uchun HTML (havola ko'rinishi va qidiruv)", () => {
  it('ruscha bosh sahifa: til, sarlavha, tavsif, canonical, og va hreflang; FAQ (o\'zbekcha) olib tashlanadi', () => {
    const out = renderRoute(html, '/ru', ROUTE_META['/ru']);
    expect(out).toContain('<html lang="ru">');
    expect(out).toContain('<title>PrepPoint — подготовка к SAT, IELTS и CEFR по AI-плану</title>');
    expect(out).toContain(`<meta name="description" content="${ROUTE_META['/ru'].description}" />`);
    expect(out).toContain('<link rel="canonical" href="https://preppoint.uz/ru" />');
    expect(out).toContain('<meta property="og:url" content="https://preppoint.uz/ru" />');
    expect(out).toContain('<meta property="og:locale" content="ru_RU" />');
    expect(out).toContain('<meta property="og:title" content="PrepPoint — подготовка к SAT, IELTS и CEFR по AI-плану" />');
    expect(out).toContain('<link rel="alternate" hreflang="uz" href="https://preppoint.uz/" />');
    expect(out).toContain('<link rel="alternate" hreflang="ru" href="https://preppoint.uz/ru" />');
    expect(out).toContain('<link rel="alternate" hreflang="x-default" href="https://preppoint.uz/" />');
    expect(ld(out)['@graph'].map((n) => n['@type'])).toEqual(['Organization', 'WebSite']);
    expect((ld(out)['@graph'][1] as { inLanguage?: string }).inLanguage).toBe('ru');
    expect(out).toContain('<meta property="og:image:alt" content="PrepPoint: подготовка к экзамену по AI-плану" />');
    expect(out).toMatch(/<noscript>[\s\S]*Включите JavaScript[\s\S]*<\/noscript>/);
  });

  it("imtihon sahifasi: o'z sarlavhasi, apostrof va & qochiriladi, hreflang yo'q", () => {
    const out = renderRoute(html, '/sat', { ...ROUTE_META['/sat'], description: 'SAT & "IELTS"' });
    expect(out).toContain("<title>SAT'ga tayyorgarlik — AI reja va mock testlar | PrepPoint</title>");
    expect(out).toContain('<meta name="description" content="SAT &amp; &quot;IELTS&quot;" />');
    expect(out).toContain('<link rel="canonical" href="https://preppoint.uz/sat" />');
    expect(out).not.toContain('hreflang');
  });

  it("o'zbekcha bosh sahifa: FAQ saqlanadi, hreflang qo'shiladi", () => {
    const out = renderRoute(html, '/', ROUTE_META['/']);
    expect(ld(out)['@graph'].map((n) => n['@type'])).toEqual(['Organization', 'WebSite', 'FAQPage']);
    expect(out).toContain('<link rel="canonical" href="https://preppoint.uz/" />');
    expect(out).toContain('hreflang="ru"');
    // ulashish kartasi (og/twitter) — index.html'dagi qisqa qo'lda yozilgan matn o'zgarmaydi
    expect(out).toContain('<meta property="og:title" content="PrepPoint — imtihonga AI reja bilan tayyorlan" />');
  });

  it("qo'llanma: Article, BreadcrumbList va FAQPage JSON-LD, og:type article, hreflang tarjimaga", () => {
    const path = '/qollanma/ielts-ga-qanday-tayyorlanish';
    const out = renderRoute(html, path, ROUTE_META[path]);
    const types = ld(out)['@graph'].map((n) => n['@type']);
    expect(types).toEqual(['Organization', 'WebSite', 'Article', 'BreadcrumbList', 'FAQPage']);
    expect(out).toContain('<meta property="og:type" content="article" />');
    expect(out).toContain(`<link rel="canonical" href="https://preppoint.uz${path}" />`);
    if (ROUTE_META['/ru/guide/kak-podgotovitsya-k-ielts']) expect(out).toContain('hreflang="ru" href="https://preppoint.uz/ru/guide/kak-podgotovitsya-k-ielts"');
  });
});

describe('sitemap va kontent', () => {
  const routes = allRoutes();
  it("sitemap har yo'lni o'z ichiga oladi, XML to'g'ri", () => {
    const xml = sitemapXml(routes);
    expect(xml.startsWith('<?xml')).toBe(true);
    for (const p of Object.keys(routes)) expect(xml).toContain(`<loc>https://preppoint.uz${p}</loc>`);
    expect(xml).not.toMatch(/&(?!amp;|lt;|gt;)/);
  });

  it('sarlavha va tavsif: noyob, uzunligi qidiruvga mos', () => {
    const titles = new Set<string>();
    for (const [p, m] of Object.entries(routes)) {
      expect(titles.has(m.title), `${p}: takror sarlavha`).toBe(false);
      titles.add(m.title);
      if (p.startsWith('/legal/')) continue;
      expect(m.title.length, `${p}: title ${m.title.length}`).toBeLessThanOrEqual(75);
      expect(m.description.length, `${p}: description ${m.description.length}`).toBeGreaterThanOrEqual(100);
      expect(m.description.length, `${p}: description ${m.description.length}`).toBeLessThanOrEqual(200);
    }
  });

  it("hreflang o'zaro: A → B bo'lsa, B → A", () => {
    for (const [p, m] of Object.entries(routes)) {
      if (!m.alternates) continue;
      for (const href of Object.values(m.alternates)) {
        expect(routes[href!], `${p} → ${href}`).toBeDefined();
        expect(Object.values(routes[href!].alternates ?? {}), `${href} → ${p}`).toContain(p);
      }
    }
  });
});

