/**
 * Ilova qobig'i: keng ekranda (≥1024 px) chapda qora menyu, telefonda pastki tab bar.
 * Test yechish, onboarding va huquqiy hujjatlar qobiqsiz (to'liq kenglikda) ochiladi.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { Logo } from './logo';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { meHasAnyPro, meHasExamPro, type ExamCode } from '@marra/shared';
import { useSession } from '../session';
import { canFullscreen, enterFullscreen, exitFullscreen, haptic, isFullscreen } from '../telegram';
import { EXAM_SHORT, fmtDayStr, usePaywall } from './ui';
import { IcHome, IcUser } from './icons';

const EXAMS: ExamCode[] = ['sat', 'ielts', 'cefr'];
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
    // yangi yo'nalish — shu imtihon uchun Pro (umumiy Pro yoki imtihon Pro'si)
    if (!g) return me.goals.length && !meHasExamPro(me, e) ? paywall('direction_pro', e) : nav('/onboarding');
    setExam(e);
    if (loc.pathname.startsWith('/plan/')) nav(`/plan/${g.id}`, { replace: true });
  };
}

function Sidebar() {
  const { me, exam } = useSession();
  const sw = useSwitchExam();
  const loc = useLocation();
  const item = (to: string, label: string, icon: ReactNode, on: boolean) => (
    <Link to={to} className={`sb-link${on ? ' on' : ''}`} aria-current={on ? 'page' : undefined} onClick={() => haptic('select')}>
      {icon}
      <span>{label}</span>
    </Link>
  );
  const p = loc.pathname;
  const anyPro = meHasAnyPro(me);
  const proLine = me.isPro && me.proUntil ? `${fmtDayStr(me.proUntil.slice(0, 10))}gacha faol` : anyPro ? `Faol: ${me.proExams.map((p) => EXAM_SHORT[p.exam]).join(', ')}` : "To'liq reja va cheksiz mock";
  return (
    <aside className="sidebar" aria-label="Asosiy menyu">
      <Link to="/" className="sb-logo" aria-label="PrepPoint — bosh sahifa"><Logo size={30} light /></Link>
      <nav className="sb-nav">
        {item('/', 'Bosh sahifa', <IcHome />, p === '/')}
        {anyPro && item('/plan', 'Reja', <IcRoute />, ['/plan', '/day', '/tests', '/result', '/vocab', '/review'].some((x) => p.startsWith(x)))}
        {anyPro && item('/ustoz', 'AI ustoz', <IcSpark />, p.startsWith('/ustoz') || p.startsWith('/speaking'))}
        {item('/profile', 'Profil', <IcUser />, p.startsWith('/profile') || p.startsWith('/stats') || p.startsWith('/support'))}
      </nav>
      <div className="grow" />
      <div className="sb-cap" aria-hidden>Imtihon</div>
      <div className="sb-exams" role="group" aria-label="Imtihon">
        {EXAMS.map((e) => {
          const has = me.goals.some((g) => g.examCode === e);
          return (
            <button key={e} type="button" className={`sb-exam ${e}${exam === e && has ? ' on' : ''}`} aria-pressed={exam === e && has} aria-label={has ? EXAM_LONG[e] : `${EXAM_LONG[e]} — maqsad qo'shish`} onClick={() => sw(e)}>
              <i aria-hidden />
              {EXAM_SHORT[e]}
              {!has && <span className="sb-plus" aria-hidden>+</span>}
            </button>
          );
        })}
      </div>
      <FullscreenToggle />
      <Link to="/pro" className={`sb-pro${anyPro ? ' on' : ''}`}>
        <b>{anyPro ? 'PrepPoint Pro' : 'PrepPoint Pro olish'}</b>
        <span>{proLine}</span>
      </Link>
    </aside>
  );
}

/** Reja yo'li belgisi (ikki nuqta orasida ilon izi). */
const IcRoute = () => (
  <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden>
    <circle cx="6" cy="18" r="2.5" />
    <circle cx="18" cy="6" r="2.5" />
    <path d="M8.5 18H14a4 4 0 0 0 0-8h-4a4 4 0 0 1 0-8h5.5" />
  </svg>
);
/** AI ustoz belgisi (yulduzcha). */
const IcSpark = () => (
  <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M12 3l2.2 5.6L20 10l-5.8 1.4L12 17l-2.2-5.6L4 10l5.8-1.4z" />
  </svg>
);

const TABS = [
  { to: '/', label: 'Bosh sahifa', icon: <IcHome /> },
  { to: '/plan', label: 'Reja', icon: <IcRoute /> },
  { to: '/ustoz', label: 'AI ustoz', icon: <IcSpark /> },
  { to: '/profile', label: 'Profil', icon: <IcUser /> },
];
export const TAB_PATHS = TABS.map((t) => t.to);

/** Qattiq paywall: Pro'siz foydalanuvchiga faqat «Bugun» (daraja testi va to'lov) va «Profil». */
const FREE_TABS = new Set(['/', '/profile']);

export function TabBar() {
  const { pathname } = useLocation();
  const { me } = useSession();
  const tabs = meHasAnyPro(me) ? TABS : TABS.filter((t) => FREE_TABS.has(t.to));
  const idx = tabs.findIndex((t) => t.to === pathname);
  if (idx < 0) return null;
  return (
    <nav className={`tabbar${tabs.length < TABS.length ? ' tb-free' : ''}`} aria-label="Asosiy menyu" style={{ ['--tabs' as string]: tabs.length }}>
      <span className="tb-pill" style={{ transform: `translateX(${idx * 100}%)` }} aria-hidden />
      {tabs.map((t) => (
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
