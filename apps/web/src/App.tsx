import { Suspense, lazy, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AUTH_EVENT, authMode } from './api';
import { openTelegramLink, tg } from './telegram';
import { LogoMark } from './components/logo';
import { Landing } from './screens/Landing';
import { ExamPage, type ExamSlug } from './screens/ExamPage';
import { isGuidePath } from './prerenderPaths';
import { isAppRoute } from './appRoutes';

// Kirgan foydalanuvchi ilovasi va hujjatlar sahifasi — alohida bo'laklar: landing ochganlar ilova kodini yuklamaydi
const MiniApp = lazy(() => import('./AppAuthed').then((m) => ({ default: m.MiniApp })));
const Legal = lazy(() => import('./screens/Legal').then((m) => ({ default: m.Legal })));
// qo'llanmalar, kalkulyatorlar va 404 — o'z bo'lagi (maqolalar matni asosiy bundle'ga kirmaydi)
const GuidesPublic = lazy(() => import('./screens/guides/GuidesPublic'));
const Loading = () => <div className="spinner" role="status" aria-label="Yuklanmoqda" />;

/** Build'da tayyorlangan HTML'ni hydrate qiladi: Suspense chegarasi prerender.tsx dagi bilan bir xil. */
function Guides() {
  return (
    <Suspense fallback={<Loading />}>
      <GuidesPublic />
    </Suspense>
  );
}

/**
 * Kirmagan brauzer: `/` — landing, `/legal/*` — hujjatlar, qo'llanma va kalkulyatorlar; ilova manzillari (chuqur
 * havolalar) — landing'ga, «Kirish» oynasi ochiq holda (kirgandan so'ng o'sha manzilga qaytadi); boshqasi — 404.
 */
function Public() {
  const loc = useLocation();
  // Route ichida — Legal useParams() bilan hujjat nomini oladi (Route'siz `doc` bo'sh qolib, «topilmadi» chiqardi)
  if (loc.pathname.startsWith('/legal/'))
    return (
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/legal/:doc" element={<Legal />} />
        </Routes>
      </Suspense>
    );
  const path = loc.pathname.replace(/\/+$/, '') || '/';
  if (path === '/ru') return <Landing lang="ru" />;
  if (path === '/sat' || path === '/ielts' || path === '/cefr') return <ExamPage exam={path.slice(1) as ExamSlug} />;
  if (path !== '/' && isAppRoute(path)) return <Navigate to="/" replace state={{ next: loc.pathname + loc.search, login: true }} />;
  if (path !== '/') return <Guides />;
  return <Landing />;
}

/** Telegram ichida, lekin initData yo'q (masalan, eski pastki klaviaturadagi web_app tugma): landing emas — qayta ochish. */
const tgWithoutInit = (): boolean => {
  const w = tg();
  return !!w && !w.initData;
};

function TgReopen() {
  return (
    <div className="screen no-tab tg-reopen">
      <LogoMark size={56} />
      <h1 className="title">Ilovani qayta oching</h1>
      <p className="mut">Telegram ilovani hisobingiz ma'lumotisiz ochdi. Pastdagi tugmani bosing yoki botdagi «Ochish» tugmasidan foydalaning.</p>
      <button type="button" className="btn btn-primary btn-block" onClick={() => openTelegramLink('https://t.me/marrauzbot?startapp')}>
        PrepPoint'ni ochish
      </button>
    </div>
  );
}

export function App() {
  const loc = useLocation();
  // Telegram (initData) → Mini App; brauzer: saqlangan sessiya → ilova, aks holda — ochiq sahifa.
  // Kirish/chiqish (`pp:auth`) va boshqa oynadagi o'zgarish (storage) qayta tanlaydi.
  const [mode, setMode] = useState(authMode);
  useEffect(() => {
    const f = () => setMode(authMode());
    window.addEventListener(AUTH_EVENT, f);
    window.addEventListener('storage', f);
    return () => {
      window.removeEventListener(AUTH_EVENT, f);
      window.removeEventListener('storage', f);
    };
  }, []);
  // qo'llanma va kalkulyatorlar — kirgan foydalanuvchiga ham ochiq sahifa (Mini App ichida emas)
  if (isGuidePath(loc.pathname) && !tg()?.initData) return <Guides />;
  if (mode === 'anon') return tgWithoutInit() ? <TgReopen /> : <Public />;
  // kalit: chiqib qayta kirganda sessiya noldan yuklanadi
  return (
    <Suspense fallback={<Loading />}>
      <MiniApp key={mode} />
    </Suspense>
  );
}
