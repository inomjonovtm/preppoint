import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AUTH_EVENT, authMode } from './api';
import { SessionProvider, useBoot, useSession } from './session';
import { ErrorBox, PaywallProvider, Spinner, fmtUzs } from './components/ui';
import { Landing } from './screens/Landing';
import { ExamPage, type ExamSlug } from './screens/ExamPage';
import { Legal } from './screens/Legal';
import { Onboarding } from './screens/onboarding/Onboarding';
import { AddExam } from './screens/AddExam';
import { Home } from './screens/Home';
import { Plan } from './screens/Plan';
import { Tests } from './screens/Tests';
import { Player } from './screens/player/Player';
import { Result } from './screens/Result';
import { Stats } from './screens/Stats';
import { Unlock } from './screens/Unlock';
import { Path } from './screens/Path';
import { Day } from './screens/Day';
import { Ustoz } from './screens/Ustoz';
import { UstozChat } from './screens/ustoz/UstozChat';
import { Profile } from './screens/Profile';
import { Pro } from './screens/Pro';
import { Review } from './screens/Review';
import { Vocab, VocabSession } from './screens/Vocab';
import { Support } from './screens/Support';
import { SpeakingHome, SpeakingSession } from './screens/Speaking';
import { Shell } from './components/shell';

/** Bot havolasidagi startapp parametri: result_<id>, pro, support (murojaat javobi), center (markaz xabari). */
function StartParamRouter() {
  const { takeStart } = useSession();
  const nav = useNavigate();
  useEffect(() => {
    const s = takeStart();
    if (!s) return;
    if (s.startsWith('result_')) nav(`/result/${s.slice(7)}`);
    else if (s === 'pro') nav('/pro');
    else if (s === 'support') nav('/support');
    else if (s === 'center') nav('/profile');
    else if (s.startsWith('speaking_')) nav(`/speaking/${s.slice(9)}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

function Authed() {
  const { me, config } = useSession();
  const loc = useLocation();
  if (me.ban) return <div className="screen no-tab"><div className="alert">Hisobingiz bloklangan. Savollar bo'lsa: @{config.supportUsername ?? ''}</div></div>;
  if (config.maintenance) return <div className="screen no-tab"><div className="title">Texnik ishlar</div><p className="mut">{config.maintenance}</p></div>;
  const needOnboarding = !me.onboarded && !loc.pathname.startsWith('/onboarding') && !loc.pathname.startsWith('/legal') && !loc.pathname.startsWith('/play') && !loc.pathname.startsWith('/result') && !loc.pathname.startsWith('/pro');
  if (needOnboarding) return <Navigate to="/onboarding" replace />;
  const price = config.plansUzs?.pro.monthly ? `${fmtUzs(config.plansUzs.pro.monthly)} / oy` : '';
  return (
    <PaywallProvider priceLine={price}>
      <StartParamRouter />
      <Routes>
        <Route element={<Shell />}>
          <Route path="/" element={<Home />} />
          <Route path="/plan/:goalId" element={<Plan />} />
          <Route path="/tests" element={<Tests />} />
          <Route path="/result/:attemptId" element={<Result />} />
          <Route path="/stats" element={<Stats />} />
          <Route path="/plan" element={<Path />} />
          <Route path="/day/:date" element={<Day />} />
          <Route path="/ustoz" element={<Ustoz />} />
          <Route path="/progress/:goalId" element={<Navigate to="/plan?view=skills" replace />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/pro" element={<Pro />} />
          <Route path="/review" element={<Review />} />
          <Route path="/vocab" element={<Vocab />} />
          <Route path="/vocab/:deckId" element={<VocabSession />} />
          <Route path="/support" element={<Support />} />
          <Route path="/speaking" element={<SpeakingHome />} />
        </Route>
        <Route path="/onboarding/*" element={<Onboarding />} />
        <Route path="/add-exam/:exam" element={<AddExam />} />
        <Route path="/unlock/:goalId" element={<Unlock />} />
        <Route path="/ustoz/chat" element={<UstozChat />} />
        <Route path="/play/:attemptId" element={<Player />} />
        <Route path="/speaking/:id" element={<SpeakingSession />} />
        <Route path="/legal/:doc" element={<Legal />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </PaywallProvider>
  );
}

function MiniApp() {
  const [boot, retry] = useBoot();
  if (boot.state === 'loading') return <Spinner />;
  if (boot.state === 'error') return <div className="screen no-tab"><ErrorBox error={boot.message} retry={retry} /></div>;
  return (
    <SessionProvider me={boot.me} config={boot.config}>
      <Authed />
    </SessionProvider>
  );
}

/**
 * Kirmagan brauzer: `/` — landing, `/legal/*` — hujjatlar; boshqa ilova manzillari (chuqur havolalar) —
 * landing'ga, «Kirish» oynasi ochiq holda; kirgandan so'ng o'sha manzilga qaytadi.
 */
function Public() {
  const loc = useLocation();
  // Route ichida — Legal useParams() bilan hujjat nomini oladi (Route'siz `doc` bo'sh qolib, «topilmadi» chiqardi)
  if (loc.pathname.startsWith('/legal/'))
    return (
      <Routes>
        <Route path="/legal/:doc" element={<Legal />} />
      </Routes>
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
  return <MiniApp key={mode} />;
}
