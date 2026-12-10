/**
 * Kirgan foydalanuvchi ilovasi (Telegram Mini App yoki brauzerda kirgan): alohida bo'lak — ochiq sahifalar
 * (landing, imtihon sahifalari) bu kodni yuklamaydi. App.tsx uni lazy() bilan ochadi.
 */
import 'katex/dist/katex.min.css';
import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { SessionProvider, useBoot, useSession } from './session';
import { ErrorBox, PaywallProvider, Spinner, fmtUzs } from './components/ui';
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
import { ProfileCenter, ProfileExams, ProfileHelp, ProfileInvite, ProfilePayments, ProfileReminders } from './screens/profile/Pages';
import { Pro } from './screens/Pro';
import { Review } from './screens/Review';
import { Drill } from './screens/Drill';
import { Vocab, VocabSession } from './screens/Vocab';
import { Support } from './screens/Support';
import { Devices } from './screens/Devices';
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
    else if (s === 'center') nav('/profile/center');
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
          <Route path="/profile/exams" element={<ProfileExams />} />
          <Route path="/profile/reminders" element={<ProfileReminders />} />
          <Route path="/profile/center" element={<ProfileCenter />} />
          <Route path="/profile/invite" element={<ProfileInvite />} />
          <Route path="/profile/help" element={<ProfileHelp />} />
          <Route path="/profile/payments" element={<ProfilePayments />} />
          <Route path="/pro" element={<Pro />} />
          <Route path="/review" element={<Review />} />
          <Route path="/vocab" element={<Vocab />} />
          <Route path="/vocab/:deckId" element={<VocabSession />} />
          <Route path="/support" element={<Support />} />
          <Route path="/devices" element={<Devices />} />
          <Route path="/speaking" element={<SpeakingHome />} />
        </Route>
        <Route path="/onboarding/*" element={<Onboarding />} />
        <Route path="/add-exam/:exam" element={<AddExam />} />
        <Route path="/unlock/:goalId" element={<Unlock />} />
        <Route path="/ustoz/chat" element={<UstozChat />} />
        <Route path="/play/:attemptId" element={<Player />} />
        <Route path="/drill/:id" element={<Drill />} />
        <Route path="/speaking/:id" element={<SpeakingSession />} />
        <Route path="/legal/:doc" element={<Legal />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </PaywallProvider>
  );
}

export function MiniApp() {
  const [boot, retry] = useBoot();
  if (boot.state === 'loading') return <Spinner />;
  if (boot.state === 'error') return <div className="screen no-tab"><ErrorBox error={boot.message} retry={retry} /></div>;
  return (
    <SessionProvider me={boot.me} config={boot.config}>
      <Authed />
    </SessionProvider>
  );
}
