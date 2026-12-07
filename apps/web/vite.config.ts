import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { ROUTE_META } from './src/seo';
import { renderRoute } from './src/seoRender';

const root = dirname(fileURLToPath(import.meta.url));

/**
 * Build oxirida har ochiq yo'l uchun dist/<yo'l>/index.html (o'z sarlavhasi, tavsifi, canonical va og) — Telegram va
 * ijtimoiy tarmoqlar havola ko'rinishini JS'siz HTML'dan oladi. nginx: try_files $uri $uri/index.html /index.html.
 */
function routeHtml(): Plugin {
  return {
    name: 'pp-route-html',
    apply: 'build',
    closeBundle() {
      const dist = join(root, 'dist');
      const html = readFileSync(join(dist, 'index.html'), 'utf8');
      for (const [path, meta] of Object.entries(ROUTE_META)) {
        const dir = path === '/' ? dist : join(dist, ...path.slice(1).split('/'));
        mkdirSync(dir, { recursive: true });
        writeFileSync(join(dir, 'index.html'), renderRoute(html, path, meta));
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), routeHtml()],
  server: { port: 5173, host: true, proxy: { '/api': 'http://localhost:3100' } },
  build: { outDir: 'dist', sourcemap: false },
});
