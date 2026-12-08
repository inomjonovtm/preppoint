/**
 * Build vaqtida ochiq sahifalarni HTML'ga chizish (scripts/prerender.mjs chaqiradi; `vite build --ssr`).
 * Natija dist/<yo'l>/index.html dagi <div id="root"> ichiga yoziladi: matn JS yuklanmasdan ko'rinadi va qidiruv
 * tizimlari (Yandex ham) o'qiydi. Brauzerda main.tsx shu HTML'ni hydrateRoot bilan «jonlantiradi» — daraxt
 * App → Public bilan bir xil bo'lishi kerak (StrictMode, ErrorBoundary va Router DOM qo'shmaydi). Qo'llanmalar
 * ilovada lazy bo'lak: Suspense chegarasi bu yerda ham bor (izoh belgilari bir xil bo'lsin), komponent esa to'g'ridan.
 */
import { Suspense } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { Landing } from './screens/Landing';
import { ExamPage } from './screens/ExamPage';
import { GuideRoute, NotFound } from './screens/guides/GuidesPublic';
import { BASE_PATHS } from './prerenderPaths';
import { allRoutes } from './seoRoutes';

const BASE = BASE_PATHS as readonly string[];

/** Build'da HTML'ga chiziladigan hamma yo'llar (landing, imtihonlar, qo'llanmalar, kalkulyatorlar). */
export const PRERENDER_PATHS: string[] = Object.entries(allRoutes())
  .filter(([, m]) => m.prerender)
  .map(([p]) => p);

function page(path: string) {
  if (path === '/') return <Landing />;
  if (path === '/ru') return <Landing lang="ru" />;
  if (BASE.includes(path)) return <ExamPage exam={path.slice(1) as 'sat' | 'ielts' | 'cefr'} />;
  return (
    <Suspense fallback={null}>
      <GuideRoute pathname={path} />
    </Suspense>
  );
}

export function render(path: string): string {
  return renderToString(<StaticRouter location={path}>{page(path)}</StaticRouter>);
}

/** dist/404.html uchun (nginx noma'lum manzilga 404 bilan beradi). Brauzer uni hydrate qilmaydi — qayta chizadi. */
export function renderNotFound(): string {
  return renderToString(
    <StaticRouter location="/404">
      <NotFound lang="uz" />
    </StaticRouter>,
  );
}
