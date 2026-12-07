/**
 * index.html'dan bitta yo'l uchun HTML: til, sarlavha, tavsif, canonical, Open Graph / Twitter, bosh sahifa
 * til versiyalari (hreflang). JSON-LD'dagi o'zbekcha FAQ faqat `/` da qoladi (boshqa sahifada u mos emas).
 * Build vaqtida vite.config.ts ishlatadi (Node), shuning uchun DOM yo'q — matn almashtirish.
 */
import { ORIGIN, type RouteMeta } from './seo';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function setMeta(html: string, attr: 'name' | 'property', key: string, value: string): string {
  const re = new RegExp(`<meta ${attr}="${key.replace(/[.:]/g, '\\$&')}" content="[^"]*" />`);
  return html.replace(re, `<meta ${attr}="${key}" content="${esc(value)}" />`);
}

export function renderRoute(html: string, path: string, meta: RouteMeta): string {
  const url = `${ORIGIN}${path}`;
  let out = html
    .replace(/<html lang="[^"]*">/, `<html lang="${meta.lang}">`)
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(meta.title)}</title>`)
    .replace(/<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${url}" />`);
  out = setMeta(out, 'name', 'description', meta.description);
  out = setMeta(out, 'property', 'og:title', meta.title);
  out = setMeta(out, 'property', 'og:description', meta.description);
  out = setMeta(out, 'property', 'og:url', url);
  out = setMeta(out, 'property', 'og:locale', meta.lang === 'ru' ? 'ru_RU' : 'uz_UZ');
  out = setMeta(out, 'name', 'twitter:title', meta.title);
  out = setMeta(out, 'name', 'twitter:description', meta.description);
  if (meta.home) {
    const alt = [
      `<link rel="alternate" hreflang="uz" href="${ORIGIN}/" />`,
      `<link rel="alternate" hreflang="ru" href="${ORIGIN}/ru" />`,
      `<link rel="alternate" hreflang="x-default" href="${ORIGIN}/" />`,
    ].join('\n    ');
    out = out.replace(/(<link rel="canonical" href="[^"]*" \/>)/, `$1\n    ${alt}`);
  }
  if (path !== '/') {
    out = out.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/, (_m, open: string, body: string, close: string) => {
      const data = JSON.parse(body) as { '@graph': { '@type': string }[] };
      data['@graph'] = data['@graph'].filter((n) => n['@type'] !== 'FAQPage');
      return `${open}\n      ${JSON.stringify(data)}\n    ${close}`;
    });
  }
  return out;
}
