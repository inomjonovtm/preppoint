/**
 * Ilova qobig'i: keng ekranda (≥1024 px) chapda qora menyu, telefonda pastki tab bar.
 * Test yechish, onboarding va huquqiy hujjatlar qobiqsiz (to'liq kenglikda) ochiladi.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { Logo } from './logo';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import type { ExamCode } from '@marra/shared';
import { useSession } from '../session';
import { canFullscreen, enterFullscreen, exitFullscreen, haptic, isFullscreen } from '../telegram';
import { EXAM_SHORT, fmtDayStr, usePaywall } from './ui';
import { IcCards, IcHome, IcPlan, IcRepeat, IcStats, IcTests, IcUser } from './icons';
import { useReviewSummary } from './learn';

const EXAMS: ExamCode[] = ['sat', 'ielts', 'milliy', 'cefr'];
const EXAM_LONG: Record<ExamCode, string> = { sat: 'SAT', ielts: 'IELTS', milliy: 'Milliy sertifikat', cefr: 'CEFR Multilevel' };

/** Tanlangan imtihonning (birinchi) maqsadi — «Reja» shunga olib boradi. */
export function useActiveGoal() {
  const { me, exam } = useSession();
  return me.goals.find((g) => g.examCode === exam) ?? null;
}

/** Imtihonni almashtirish: maqsad bo'lmasa — yangi maqsad (onboarding). */
export function useSwitchExam() {
  const { me, setExam } = useSession();
  const nav = useNavigate();
  const loc = useLocation();
  const paywall = usePaywall();
  return (e: ExamCode) => {
    haptic('select');
    const g = me.goals.find((x) => x.examCode === e);
    // yangi yo'nalish — faqat Pro
    if (!g) return me.goals.length && !me.isPro ? paywall('direction_pro') : nav('/onboarding');
    setExam(e);
    if (loc.pathname.startsWith('/plan/')) nav(`/plan/${g.id}`, { replace: true });
  };
}

function Sidebar() {
  const { me, exam } = useSession();
  const goal = useActiveGoal();
  const sw = useSwitchExam();
  const loc = useLocation();
  const review = useReviewSummary();
  const item = (to: string, label: string, icon: ReactNode, on: boolean, badge?: number) => (
    <Link to={to} className={`sb-link${on ? ' on' : ''}`} aria-current={on ? 'page' : undefined} onClick={() => haptic('select')}>
      {icon}
      <span>{label}</span>
      {badge ? <em className="sb-badge" aria-label={`${badge} ta bugun`}>{badge > 99 ? '99+' : badge}</em> : null}
    </Link>
  );
  const p = loc.pathname;
  const proLine = me.isPro && me.proUntil ? `${fmtDayStr(me.proUntil.slice(0, 10))}gacha faol` : "To'liq reja va cheksiz mock";
  return (
    <aside className="sidebar" aria-label="Asosiy menyu">
      <Link to="/" className="sb-logo" aria-label="PrepPoint — bosh sahifa"><Logo size={30} light /></Link>
      <nav className="sb-nav">
        {item('/', 'Bugun', <IcHome />, p === '/')}
        {item(goal ? `/plan/${goal.id}` : '/onboarding', 'Reja', <IcPlan />, p.startsWith('/plan/'))}
        {item('/tests', 'Testlar', <IcTests />, p.startsWith('/tests'))}
        {item('/review', 'Takrorlash', <IcRepeat />, p.startsWith('/review'), review?.due)}
        {item('/vocab', "Lug'at", <IcCards />, p.startsWith('/vocab'))}
        {item('/stats', 'Natijalar', <IcStats />, p.startsWith('/stats') || p.startsWith('/result'))}
        {item('/profile', 'Profil', <IcUser />, p.startsWith('/profile'))}
      </nav>
      <div className="grow" />
      <div className="sb-exams" role="group" aria-label="Imtihon">
        {EXAMS.map((e) => {
          const has = me.goals.some((g) => g.examCode === e);
          return (
            <button key={e} type="button" className={`sb-exam ${e}${exam === e && has ? ' on' : ''}`} aria-pressed={exam === e && has} aria-label={has ? EXAM_LONG[e] : `${EXAM_LONG[e]} — maqsad qo'shish`} onClick={() => sw(e)}>
              {!has && <span className="sb-plus" aria-hidden>+</span>}
              {EXAM_SHORT[e]}
            </button>
          );
        })}
      </div>
      <FullscreenToggle />
      <Link to="/pro" className={`sb-pro${me.isPro ? ' on' : ''}`}>
        <b>{me.isPro ? 'PrepPoint Pro' : 'PrepPoint Pro olish'}</b>
        <span>{proLine}</span>
      </Link>
    </aside>
  );
}

const TABS = [
  { to: '/', label: 'Bugun', icon: <IcHome /> },
  { to: '/tests', label: 'Testlar', icon: <IcTests /> },
  { to: '/stats', label: 'Natijalar', icon: <IcStats /> },
  { to: '/profile', label: 'Profil', icon: <IcUser /> },
];
export const TAB_PATHS = TABS.map((t) => t.to);

export function TabBar() {
  const { pathname } = useLocation();
  const idx = TABS.findIndex((t) => t.to === pathname);
  if (idx < 0) return null;
  return (
    <nav className="tabbar" aria-label="Asosiy menyu">
      <span className="tb-pill" style={{ transform: `translateX(${idx * 100}%)` }} aria-hidden />
      {TABS.map((t) => (
        <NavLink key={t.to} to={t.to} end className={({ isActive }) => (isActive ? 'active' : '')} onClick={() => haptic('select')}>
          {t.icon}
          <span>{t.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

export function Shell() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <div className="shell">
      <Sidebar />
      <main className="shell-main">
        <div key={pathname} className="route">
          <Outlet />
        </div>
      </main>
      <TabBar />
    </div>
  );
}

/** Kompyuterdagi Telegram: to'liq ekranga o'tish/chiqish (avtomatik o'tmagan bo'lsa ham bir bosishda). */
function FullscreenToggle() {
  const [full, setFull] = useState(isFullscreen());
  useEffect(() => {
    const w = (window as unknown as { Telegram?: { WebApp?: { onEvent(e: string, f: () => void): void; offEvent(e: string, f: () => void): void } } }).Telegram?.WebApp;
    const on = () => setFull(isFullscreen());
    w?.onEvent('fullscreenChanged', on);
    return () => w?.offEvent('fullscreenChanged', on);
  }, []);
  if (!canFullscreen()) return null;
  return (
    <button type="button" className="sb-fs" onClick={() => (full ? exitFullscreen() : enterFullscreen())} aria-pressed={full}>
      {full ? "To'liq ekrandan chiqish" : "To'liq ekran"}
    </button>
  );
}
