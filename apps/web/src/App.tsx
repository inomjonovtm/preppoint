import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { authInitData } from './api';
import { SessionProvider, useBoot, useSession } from './session';
import { ErrorBox, PaywallProvider, Spinner, fmtUzs } from './components/ui';
import { Landing } from './screens/Landing';
import { Legal } from './screens/Legal';
import { Onboarding } from './screens/onboarding/Onboarding';
import { Home } from './screens/Home';
import { Plan } from './screens/Plan';
import { Tests } from './screens/Tests';
import { Player } from './screens/player/Player';
import { Result } from './screens/Result';
import { Stats } from './screens/Stats';
import { Profile } from './screens/Profile';
import { Pro } from './screens/Pro';
import { Review } from './screens/Review';
import { Vocab, VocabSession } from './screens/Vocab';
import { Shell } from './components/shell';

/** Bot havolasidagi startapp parametri: result_<id>, pro, plan. */
function StartParamRouter() {
  const { takeStart } = useSession();
  const nav = useNavigate();
  useEffect(() => {
    const s = takeStart();
    if (!s) return;
    if (s.startsWith('result_')) nav(`/result/${s.slice(7)}`);
    else if (s === 'pro') nav('/pro');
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
          <Route path="/profile" element={<Profile />} />
          <Route path="/pro" element={<Pro />} />
          <Route path="/review" element={<Review />} />
          <Route path="/vocab" element={<Vocab />} />
          <Route path="/vocab/:deckId" element={<VocabSession />} />
        </Route>
        <Route path="/onboarding/*" element={<Onboarding />} />
        <Route path="/play/:attemptId" element={<Player />} />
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

export function App() {
  const loc = useLocation();
  // Brauzerda (Telegram'siz): ochiq sahifa va huquqiy hujjatlar
  if (!authInitData()) {
    if (loc.pathname.startsWith('/legal/')) return <Legal />;
    return <Landing />;
  }
  return <MiniApp />;
}
