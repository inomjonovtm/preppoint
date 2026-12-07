import { Suspense, lazy, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AUTH_EVENT, authMode } from './api';
import { Landing } from './screens/Landing';
import { ExamPage, type ExamSlug } from './screens/ExamPage';

// Kirgan foydalanuvchi ilovasi va hujjatlar sahifasi — alohida bo'laklar: landing ochganlar ilova kodini yuklamaydi
const MiniApp = lazy(() => import('./AppAuthed').then((m) => ({ default: m.MiniApp })));
const Legal = lazy(() => import('./screens/Legal').then((m) => ({ default: m.Legal })));
const Loading = () => <div className="spinner" role="status" aria-label="Yuklanmoqda" />;

/**
 * Kirmagan brauzer: `/` — landing, `/legal/*` — hujjatlar; boshqa ilova manzillari (chuqur havolalar) —
 * landing'ga, «Kirish» oynasi ochiq holda; kirgandan so'ng o'sha manzilga qaytadi.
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
  if (path !== '/') return <Navigate to="/" replace state={{ next: loc.pathname + loc.search, login: true }} />;
  return <Landing />;
}

export function App() {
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
  if (mode === 'anon') return <Public />;
  // kalit: chiqib qayta kirganda sessiya noldan yuklanadi
  return (
    <Suspense fallback={<Loading />}>
      <MiniApp key={mode} />
    </Suspense>
  );
}
