/**
 * index.html'dan bitta yo'l uchun HTML: til, sarlavha, tavsif, canonical, Open Graph / Twitter, bosh sahifa
 * til versiyalari (hreflang). JSON-LD'dagi o'zbekcha FAQ faqat `/` da qoladi (boshqa sahifada u mos emas).
 * Build vaqtida vite.config.ts ishlatadi (Node), shuning uchun DOM yo'q — matn almashtirish.
 */
import { ORIGIN } from './seo';
import type { FullMeta } from './seoRoutes';

const RU_NOSCRIPT = `<noscript>
      <main style="max-width: 640px; margin: 48px auto; padding: 0 20px; font-family: system-ui, sans-serif; color: #111; line-height: 1.55">
        <h1>PrepPoint — подготовка к экзамену по AI-плану</h1>
        <p>SAT, IELTS и CEFR Multilevel: бесплатный тест уровня, AI-план до даты экзамена, ежедневные задания, пробные тесты и Устоз Нур.</p>
        <p>Включите JavaScript или откройте в Telegram: <a href="https://t.me/marrauzbot">@marrauzbot</a>.</p>
      </main>
    </noscript>`;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function setMeta(html: string, attr: 'name' | 'property', key: string, value: string): string {
  const re = new RegExp(`<meta ${attr}="${key.replace(/[.:]/g, '\\$&')}" content="[^"]*" />`);
  return html.replace(re, `<meta ${attr}="${key}" content="${esc(value)}" />`);
}

export function renderRoute(html: string, path: string, meta: FullMeta): string {
  const url = `${ORIGIN}${path}`;
  let out = html
    .replace(/<html lang="[^"]*">/, `<html lang="${meta.lang}">`)
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(meta.title)}</title>`)
    .replace(/<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${url}" />`);
  out = setMeta(out, 'name', 'description', meta.description);
  out = setMeta(out, 'property', 'og:url', url);
  out = setMeta(out, 'property', 'og:locale', meta.lang === 'ru' ? 'ru_RU' : 'uz_UZ');
  if (meta.ogType) out = setMeta(out, 'property', 'og:type', meta.ogType);
  // `/` ning ulashish kartasi — index.html'dagi qisqa qo'lda yozilgan matn (Telegram/ijtimoiy tarmoq ko'rinishi)
  if (path !== '/') {
    out = setMeta(out, 'property', 'og:title', meta.title);
    out = setMeta(out, 'property', 'og:description', meta.description);
    out = setMeta(out, 'name', 'twitter:title', meta.title);
    out = setMeta(out, 'name', 'twitter:description', meta.description);
  }
  if (meta.lang === 'ru') {
    out = setMeta(out, 'property', 'og:image:alt', 'PrepPoint: подготовка к экзамену по AI-плану');
    out = out.replace(/<noscript>[\s\S]*?<\/noscript>/, RU_NOSCRIPT);
  }
  if (meta.alternates) {
    const a = meta.alternates;
    const alt = [
      ...Object.entries(a).map(([lang, href]) => `<link rel="alternate" hreflang="${lang}" href="${ORIGIN}${href}" />`),
      `<link rel="alternate" hreflang="x-default" href="${ORIGIN}${a.uz ?? a.ru}" />`,
    ].join('\n    ');
    out = out.replace(/(<link rel="canonical" href="[^"]*" \/>)/, `$1\n    ${alt}`);
  }
  if (path !== '/') {
    out = out.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/, (_m, open: string, body: string, close: string) => {
      const data = JSON.parse(body) as { '@graph': ({ '@type': string } & Record<string, unknown>)[] };
      data['@graph'] = data['@graph']
        .filter((n) => n['@type'] !== 'FAQPage')
        .map((n) => (n['@type'] === 'WebSite' ? { ...n, inLanguage: meta.lang } : n))
        .concat((meta.jsonLd ?? []) as typeof data['@graph']);
      return `${open}\n      ${JSON.stringify(data)}\n    ${close}`;
    });
  }
  return out;
}
