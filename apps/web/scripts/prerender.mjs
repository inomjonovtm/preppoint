/**
 * `vite build` (brauzer) va `vite build --ssr src/prerender.tsx --outDir dist-ssr` dan keyin: ochiq sahifalarni
 * dist/<yo'l>/index.html dagi <div id="root"></div> ichiga yozadi (data-pre — qaysi yo'l uchun). dist-ssr o'chiriladi.
 * npm run build -w @marra/web shu tartibda chaqiradi.
 */
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const ssrDir = join(root, 'dist-ssr');
const { render, PRERENDER_PATHS } = await import(pathToFileURL(join(ssrDir, 'prerender.js')).href);

const EMPTY = '<div id="root"></div>';
for (const path of PRERENDER_PATHS) {
  const file = path === '/' ? join(dist, 'index.html') : join(dist, ...path.slice(1).split('/'), 'index.html');
  const html = readFileSync(file, 'utf8');
  if (html.split(EMPTY).length !== 2) throw new Error(`${file}: bo'sh <div id="root"></div> topilmadi`);
  const body = render(path);
  if (body.length < 2000) throw new Error(`${path}: chizilgan HTML juda qisqa (${body.length})`);
  writeFileSync(file, html.replace(EMPTY, () => `<div id="root" data-pre="${path}">${body}</div>`));
  console.log(`prerender ${path}: ${Math.round(body.length / 1024)} KB`);
}
rmSync(ssrDir, { recursive: true, force: true });
