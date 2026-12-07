import { useEffect, useState } from 'react';
import { Logo } from './logo';
import { Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import type { AdminPermission } from '@marra/shared';
import { useAuth } from './auth';
import { Modal } from './controls';
import { canLeave, leave, leaveTo } from './guard';
import { Empty, Spinner } from './ui';
import { LoginPage } from './pages/Login';
import { DashboardPage } from './pages/Dashboard';
import { PlanHealthPage } from './pages/PlanHealth';
import { UsersPage } from './pages/Users';
import { UserDetailPage } from './pages/UserDetail';
import { PaymentsPage } from './pages/Payments';
import { SettingsPage } from './pages/Settings';
import { ExamsPage } from './pages/Exams';
import { TestsPage } from './pages/Tests';
import { TestEditorPage } from './pages/TestEditor';
import { ImportPage } from './pages/Import';
import { ExamDatesPage } from './pages/ExamDates';
import { AiUsagePage } from './pages/AiUsage';
import { BotPage } from './pages/Bot';
import { AdminsPage } from './pages/Admins';
import { AuditPage } from './pages/Audit';
import { ReportsPage } from './pages/Reports';
import { ClientErrorsPage } from './pages/ClientErrors';
import { AiGeneratorPage } from './pages/AiGenerator';
import { SupportPage } from './pages/Support';
import { CenterDetailPage, CentersPage } from './pages/Centers';
import { AccountPage } from './pages/Account';
import { CenterHomePage } from './pages/center/CenterHome';
import { CenterMembersPage } from './pages/center/Members';
import { CenterBehindPage } from './pages/center/Behind';
import { resetCenterHome, syncCenter, useCenterHome } from './pages/center/common';
import { useOpenReports } from './quality';
import { useOpenSupport } from './supportStore';

type BadgeKind = 'reports' | 'support' | 'pending';
interface NavItem {
  to: string;
  label: string;
  /** null — har qanday rol (masalan «Hisob»). */
  perm: AdminPermission | null;
  badge?: BadgeKind;
  end?: boolean;
}
type NavSec = { sec: string; items: NavItem[] };

const NAV: NavSec[] = [
  {
    sec: '',
    items: [
      { to: '/dashboard', label: 'Dashboard', perm: 'analytics.read' },
      { to: '/plan-health', label: 'AI reja', perm: 'users.read' },
      { to: '/users', label: 'Foydalanuvchilar', perm: 'users.read' },
      { to: '/payments', label: "To'lovlar", perm: 'users.read' },
      { to: '/support', label: 'Murojaatlar', perm: 'support.reply', badge: 'support' },
    ],
  },
  {
    sec: 'Kontent',
    items: [
      { to: '/tests', label: 'Testlar', perm: 'content.write' },
      { to: '/reports', label: 'Shikoyatlar', perm: 'content.write', badge: 'reports' },
      { to: '/ai-generator', label: 'AI generator', perm: 'content.write' },
      { to: '/exams', label: 'Fanlar va mavzular', perm: 'content.write' },
      { to: '/import', label: 'Import', perm: 'content.write' },
      { to: '/exam-dates', label: 'Imtihon sanalari', perm: 'content.write' },
    ],
  },
  {
    sec: 'Tahlil',
    items: [{ to: '/client-errors', label: 'Ilova xatolari', perm: 'analytics.read' }],
  },
  {
    sec: 'Hamkorlar',
    items: [{ to: '/centers', label: "O'quv markazlari", perm: 'centers.manage' }],
  },
  {
    sec: 'Platforma',
    items: [
      { to: '/ai', label: 'AI baholash', perm: 'analytics.read' },
      { to: '/bot', label: 'Bot', perm: 'bot.manage' },
      { to: '/settings', label: 'Sozlamalar', perm: 'settings.manage' },
      { to: '/admins', label: 'Adminlar', perm: 'admins.manage' },
      { to: '/audit', label: 'Audit jurnali', perm: 'audit.read' },
      { to: '/account', label: 'Hisob', perm: null },
    ],
  },
];

/** Markaz admini: faqat o'z markazi. */
const CENTER_NAV: NavSec[] = [
  {
    sec: '',
    items: [
      { to: '/center', label: 'Dashboard', perm: 'center.own', end: true },
      { to: '/center/members', label: "O'quvchilar", perm: 'center.own', badge: 'pending' },
      { to: '/center/behind', label: 'Orqada qolganlar', perm: 'center.own' },
      { to: '/account', label: 'Hisob', perm: null },
    ],
  },
];

const ROLE: Record<string, string> = { owner: 'egasi', content: 'kontent', support: "qo'llab-quvvatlash", center: "o'quv markazi" };

const NavCount = ({ n, label }: { n: number | null | undefined; label: string }) =>
  n ? (
    <span className="nav-n" aria-label={`${n} ta ${label}`}>
      {n > 99 ? '99+' : n}
    </span>
  ) : null;
/** Markaz adminida kutayotgan so'rovlar soni (markaz holatidan). */
const PendingCount = () => <NavCount n={useCenterHome().data?.stats.pending} label="kutilmoqda" />;

function SideNav({ onGo, center }: { onGo?: () => void; center?: boolean }) {
  const { me, can, logout } = useAuth();
  const nav = useNavigate();
  const reports = useOpenReports(!center && can('content.write'));
  const support = useOpenSupport(!center && can('support.reply'));
  return (
    <>
      <div className="logo">
        <Logo size={28} light />
        <small>{center ? 'markaz' : 'admin'}</small>
      </div>
      {center && (
        <div className="ctr-card">
          <span className="ctr-l">O'quv markazi</span>
          <b>{me?.centerName || 'Markaz'}</b>
        </div>
      )}
      <nav className="nav" aria-label="Asosiy menyu">
        {(center ? CENTER_NAV : NAV).map((s) => {
          const items = s.items.filter((i) => i.perm === null || can(i.perm));
          if (!items.length) return null;
          return (
            <div key={s.sec || 'main'} className="nav-g">
              {s.sec && <div className="nav-sec">{s.sec}</div>}
              {items.map((i) => (
                <NavLink
                  key={i.to}
                  to={i.to}
                  end={i.end}
                  className={({ isActive }) => `nav-a${isActive ? ' is-on' : ''}`}
                  onClick={(e) => {
                    if (leave.dirty()) {
                      e.preventDefault();
                      void leaveTo(nav, i.to).then(() => onGo?.());
                    } else onGo?.();
                  }}
                >
                  {i.label}
                  {i.badge === 'reports' && <NavCount n={reports} label="ochiq shikoyat" />}
                  {i.badge === 'support' && <NavCount n={support} label="ochiq murojaat" />}
                  {i.badge === 'pending' && <PendingCount />}
                </NavLink>
              ))}
            </div>
          );
        })}
      </nav>
      <div className="grow" />
      <div className="me">
        <span className="me-a" aria-hidden="true">
          {(me?.name ?? '?').slice(0, 1).toUpperCase()}
        </span>
        <div className="me-t">
          <b>{me?.name}</b>
          <span>{ROLE[me?.role ?? ''] ?? me?.role}</span>
        </div>
        <button
          type="button"
          className="me-out"
          onClick={async () => {
            if (!(await canLeave())) return;
            resetCenterHome();
            logout();
          }}
        >
          Chiqish
        </button>
      </div>
    </>
  );
}

function Layout({ center }: { center?: boolean }) {
  const loc = useLocation();
  const { me } = useAuth();
  const [drawer, setDrawer] = useState(false);
  const flush = /^\/tests\/[^/]+/.test(loc.pathname);
  useEffect(() => setDrawer(false), [loc.pathname]);
  useEffect(() => {
    if (center) syncCenter(me?.centerId);
  }, [center, me?.centerId]);
  return (
    <div className={`shell${flush ? ' shell-flush' : ''}${center ? ' shell-center' : ''}`}>
      <aside className="side">
        <SideNav center={center} />
      </aside>
      <header className="topbar">
        <button type="button" className="btn btn-well btn-sm" aria-expanded={drawer} onClick={() => setDrawer(true)}>
          Menyu
        </button>
        <div className="logo logo-sm">
          <Logo size={24} light />
        </div>
        {center && <span className="topbar-c">{me?.centerName}</span>}
      </header>
      <Modal open={drawer} onClose={() => setDrawer(false)} side="left" className="drawer">
        <div className="side side-in">
          <SideNav center={center} onGo={() => setDrawer(false)} />
        </div>
      </Modal>
      <main className={flush ? 'main main-flush' : 'main'} id="main">
        <Outlet />
      </main>
    </div>
  );
}

function Guard({ perm, children }: { perm: AdminPermission; children: JSX.Element }) {
  const { can } = useAuth();
  return can(perm) ? children : <Empty hint="Bu bo'limni ko'rish uchun rolingizda ruxsat yo'q. Egasidan so'rang.">Ruxsat yo'q</Empty>;
}

const UserDetailKeyed = () => {
  const { id } = useParams();
  return <UserDetailPage key={id} />;
};
const EditorKeyed = () => {
  const { id } = useParams();
  return <TestEditorPage key={id} />;
};
const CenterKeyed = () => {
  const { id } = useParams();
  return <CenterDetailPage key={id} />;
};

const CENTER_PATH = /^\/(center(\/members|\/behind)?|account)$/;

export function App() {
  const { me, booting, can } = useAuth();
  const loc = useLocation();
  if (booting) return <Spinner />;
  if (!me)
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<Navigate to="/login" replace state={{ from: loc.pathname }} />} />
      </Routes>
    );

  // Markaz admini: faqat o'z markazi sahifalari; boshqa har qanday manzil markaz dashboardiga.
  if (me.role === 'center') {
    const from = (loc.state as { from?: string } | null)?.from;
    return (
      <Routes>
        <Route path="/login" element={<Navigate to={from && CENTER_PATH.test(from) ? from : '/center'} replace />} />
        <Route element={<Layout center />}>
          <Route path="center" element={<CenterHomePage />} />
          <Route path="center/members" element={<CenterMembersPage />} />
          <Route path="center/behind" element={<CenterBehindPage />} />
          <Route path="account" element={<AccountPage />} />
          <Route path="*" element={<Navigate to="/center" replace />} />
        </Route>
      </Routes>
    );
  }

  const home = NAV.flatMap((s) => s.items).find((i) => i.perm && can(i.perm))?.to ?? '/account';
  return (
    <Routes>
      <Route path="/login" element={<Navigate to={(loc.state as { from?: string } | null)?.from || home} replace />} />
      <Route element={<Layout />}>
        <Route index element={<Navigate to={home} replace />} />
        <Route path="dashboard" element={<Guard perm="analytics.read"><DashboardPage /></Guard>} />
        <Route path="plan-health" element={<Guard perm="users.read"><PlanHealthPage /></Guard>} />
        <Route path="users" element={<Guard perm="users.read"><UsersPage /></Guard>} />
        <Route path="users/:id" element={<Guard perm="users.read"><UserDetailKeyed /></Guard>} />
        <Route path="payments" element={<Guard perm="users.read"><PaymentsPage /></Guard>} />
        <Route path="support" element={<Guard perm="support.reply"><SupportPage /></Guard>} />
        <Route path="tests" element={<Guard perm="content.write"><TestsPage /></Guard>} />
        <Route path="tests/:id" element={<Guard perm="content.write"><EditorKeyed /></Guard>} />
        <Route path="reports" element={<Guard perm="content.write"><ReportsPage /></Guard>} />
        <Route path="ai-generator" element={<Guard perm="content.write"><AiGeneratorPage /></Guard>} />
        <Route path="client-errors" element={<Guard perm="analytics.read"><ClientErrorsPage /></Guard>} />
        <Route path="exams" element={<Guard perm="content.write"><ExamsPage /></Guard>} />
        <Route path="import" element={<Guard perm="content.write"><ImportPage /></Guard>} />
        <Route path="exam-dates" element={<Guard perm="content.write"><ExamDatesPage /></Guard>} />
        <Route path="centers" element={<Guard perm="centers.manage"><CentersPage /></Guard>} />
        <Route path="centers/:id" element={<Guard perm="centers.manage"><CenterKeyed /></Guard>} />
        <Route path="ai" element={<Guard perm="analytics.read"><AiUsagePage /></Guard>} />
        <Route path="bot" element={<Guard perm="bot.manage"><BotPage /></Guard>} />
        <Route path="settings" element={<Guard perm="settings.manage"><SettingsPage /></Guard>} />
        <Route path="admins" element={<Guard perm="admins.manage"><AdminsPage /></Guard>} />
        <Route path="audit" element={<Guard perm="audit.read"><AuditPage /></Guard>} />
        <Route path="account" element={<AccountPage />} />
        <Route path="*" element={<Empty hint="Manzil noto'g'ri yoki sahifa ko'chirilgan.">Sahifa topilmadi</Empty>} />
      </Route>
    </Routes>
  );
}
