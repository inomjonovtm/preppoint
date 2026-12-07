import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ROUTE_META } from '../src/seo';
import { renderRoute } from '../src/seoRender';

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
});
