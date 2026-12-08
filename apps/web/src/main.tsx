import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/dm-sans';
import './styles.css';
import { setupTelegram, tg } from './telegram';
import { ErrorBoundary, installErrorReporting } from './errors';
import { authMode } from './api';
import { isGuidePath, prerenderPathOf } from './prerenderPaths';
import { App } from './App';

installErrorReporting();
setupTelegram();

const tree = (
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>
);

/**
 * Ochiq sahifalarning HTML'i build vaqtida tayyorlangan (prerender.tsx; `data-pre` — qaysi yo'l uchun). Kirmagan
 * foydalanuvchi o'sha manzilda bo'lsa — hydrate (animatsiyalar qaytadan boshlanmaydi). Aks holda (Telegram, kirgan,
 * boshqa manzil) tayyor HTML olib tashlanadi va ilova noldan chiziladi; pp-boot.js uni oldindan yashirgan.
 */
const root = document.getElementById('root')!;
const pre = root.dataset.pre;
const here = prerenderPathOf(location.pathname);
// Telegram ichida (initData'siz ham) hydrate yo'q: App u yerda landing emas, boshqa ekran chizadi
// qo'llanmalar kirgan foydalanuvchiga ham shu HTML bilan ko'rinadi (App ularni Mini App'siz chizadi)
if (pre && here === pre && (authMode() === 'anon' || isGuidePath(location.pathname)) && !tg()) {
  document.documentElement.classList.remove('pp-cr');
  hydrateRoot(root, tree);
} else {
  root.textContent = '';
  delete root.dataset.pre;
  document.documentElement.classList.remove('pp-cr');
  createRoot(root).render(tree);
}
