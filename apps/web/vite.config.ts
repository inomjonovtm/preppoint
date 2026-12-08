import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { allRoutes, sitemapXml } from './src/seoRoutes';
import { renderRoute } from './src/seoRender';

const root = dirname(fileURLToPath(import.meta.url));

/**
 * Build oxirida har ochiq yo'l uchun dist/<yo'l>/index.html (o'z sarlavhasi, tavsifi, canonical, og, hreflang va
 * JSON-LD) — Telegram va ijtimoiy tarmoqlar havola ko'rinishini JS'siz HTML'dan oladi; dist/sitemap.xml ham shu
 * ro'yxatdan (qo'llanma qo'shilsa, sitemap o'zi yangilanadi). nginx: try_files $uri $uri/index.html.
 */
function routeHtml(): Plugin {
  let ssr = false;
  return {
    name: 'pp-route-html',
    apply: 'build',
    configResolved(c) {
      ssr = !!c.build.ssr;
    },
    closeBundle() {
      // SSR build (prerender.tsx) — HTML'ga tegmaydi; matnni scripts/prerender.mjs yozadi
      if (ssr) return;
      const dist = join(root, 'dist');
      const html = readFileSync(join(dist, 'index.html'), 'utf8');
      const routes = allRoutes();
      for (const [path, meta] of Object.entries(routes)) {
        const dir = path === '/' ? dist : join(dist, ...path.slice(1).split('/'));
        mkdirSync(dir, { recursive: true });
        writeFileSync(join(dir, 'index.html'), renderRoute(html, path, meta));
      }
      writeFileSync(join(dist, 'sitemap.xml'), sitemapXml(routes));
    },
  };
}

export default defineConfig({
  plugins: [react(), routeHtml()],
  server: { port: 5173, host: true, proxy: { '/api': 'http://localhost:3100' } },
  build: { outDir: 'dist', sourcemap: false },
  // prerender (vite build --ssr): CSS import qiladigan paketlar va ish maydoni paketi bundle ichida qoladi
  ssr: { noExternal: ['@marra/shared', /^@fontsource/] },
});
