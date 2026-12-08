/**
 * `vite build` (brauzer) va `vite build --ssr src/prerender.tsx --outDir dist-ssr` dan keyin: ochiq sahifalarni
 * dist/<yo'l>/index.html dagi <div id="root"></div> ichiga yozadi (data-pre — qaysi yo'l uchun). Yana dist/404.html
 * (noindex; nginx noma'lum manzilga 404 holati bilan beradi). dist-ssr o'chiriladi.
 * npm run build -w @marra/web shu tartibda chaqiradi.
 */
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const dist = join(root, 'dist');
const ssrDir = join(root, 'dist-ssr');
const { render, renderNotFound, PRERENDER_PATHS } = await import(pathToFileURL(join(ssrDir, 'prerender.js')).href);

const EMPTY = '<div id="root"></div>';
const fileOf = (path) => (path === '/' ? join(dist, 'index.html') : join(dist, ...path.slice(1).split('/'), 'index.html'));
const fill = (html, file, attr, body) => {
  if (html.split(EMPTY).length !== 2) throw new Error(`${file}: bo'sh <div id="root"></div> topilmadi`);
  return html.replace(EMPTY, () => `<div id="root" data-pre="${attr}">${body}</div>`);
};

// 404 — sof index.html'dan (prerender'dan oldin: «/» HTML'i hali bo'sh)
{
  const file = join(dist, 'index.html');
  let html = readFileSync(file, 'utf8');
  html = html
    .replace(/<title>[^<]*<\/title>/, '<title>Sahifa topilmadi — PrepPoint</title>')
    .replace(/<link rel="canonical" href="[^"]*" \/>\s*/, '')
    .replace(/<link rel="alternate" hreflang="[^"]*" href="[^"]*" \/>\s*/g, '')
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\s*/, '')
    .replace('<meta name="viewport"', '<meta name="robots" content="noindex" />\n    <meta name="viewport"');
  if (!html.includes('name="robots"')) throw new Error('404.html: robots meta qo\'yilmadi');
  writeFileSync(join(dist, '404.html'), fill(html, '404.html', '/404', renderNotFound()));
  console.log('prerender 404.html');
}

for (const path of PRERENDER_PATHS) {
  const file = fileOf(path);
  const html = readFileSync(file, 'utf8');
  const body = render(path);
  if (body.length < 2000) throw new Error(`${path}: chizilgan HTML juda qisqa (${body.length})`);
  writeFileSync(file, fill(html, file, path, body));
  console.log(`prerender ${path}: ${Math.round(body.length / 1024)} KB`);
}
rmSync(ssrDir, { recursive: true, force: true });
