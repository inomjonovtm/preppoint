/**
 * Build vaqtida ochiq sahifalarni HTML'ga chizish (scripts/prerender.mjs chaqiradi; `vite build --ssr`).
 * Natija dist/<yo'l>/index.html dagi <div id="root"> ichiga yoziladi: matn JS yuklanmasdan ko'rinadi va qidiruv
 * tizimlari (Yandex ham) o'qiydi. Brauzerda main.tsx shu HTML'ni hydrateRoot bilan «jonlantiradi» — daraxt
 * App → Public bilan bir xil bo'lishi kerak (StrictMode, ErrorBoundary va Router DOM qo'shmaydi).
 */
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { Landing } from './screens/Landing';
import { ExamPage } from './screens/ExamPage';
import { PRERENDER_PATHS, type PrerenderPath } from './prerenderPaths';

function page(path: PrerenderPath) {
  if (path === '/') return <Landing />;
  if (path === '/ru') return <Landing lang="ru" />;
  return <ExamPage exam={path.slice(1) as 'sat' | 'ielts' | 'cefr'} />;
}

export function render(path: PrerenderPath): string {
  return renderToString(<StaticRouter location={path}>{page(path)}</StaticRouter>);
}

export { PRERENDER_PATHS };
