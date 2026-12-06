import { useEffect, useState } from 'react';
import { Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import type { AdminPermission } from '@marra/shared';
import { useAuth } from './auth';
import { Modal } from './controls';
import { canLeave, leave, leaveTo } from './guard';
import { Empty, Spinner } from './ui';
import { LoginPage } from './pages/Login';
import { DashboardPage } from './pages/Dashboard';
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
import { useOpenReports } from './quality';

const NAV: { sec: string; items: { to: string; label: string; perm: AdminPermission; badge?: 'reports' }[] }[] = [
  {
    sec: '',
    items: [
      { to: '/dashboard', label: 'Dashboard', perm: 'analytics.read' },
      { to: '/users', label: 'Foydalanuvchilar', perm: 'users.read' },
      { to: '/payments', label: "To'lovlar", perm: 'users.read' },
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
    sec: 'Platforma',
    items: [
      { to: '/ai', label: 'AI baholash', perm: 'analytics.read' },
      { to: '/bot', label: 'Bot', perm: 'bot.manage' },
      { to: '/settings', label: 'Sozlamalar', perm: 'settings.manage' },
      { to: '/admins', label: 'Adminlar', perm: 'admins.manage' },
      { to: '/audit', label: 'Audit jurnali', perm: 'audit.read' },
    ],
  },
];
const ROLE: Record<string, string> = { owner: 'egasi', content: 'kontent', support: "qo'llab-quvvatlash" };

function SideNav({ onGo }: { onGo?: () => void }) {
  const { me, can, logout } = useAuth();
  const nav = useNavigate();
  const openReports = useOpenReports(can('content.write'));
  return (
    <>
      <div className="logo">
        marra<span>.</span>
        <small>admin</small>
      </div>
      <nav className="nav" aria-label="Asosiy menyu">
        {NAV.map((s) => {
          const items = s.items.filter((i) => can(i.perm));
          if (!items.length) return null;
          return (
            <div key={s.sec || 'main'} className="nav-g">
              {s.sec && <div className="nav-sec">{s.sec}</div>}
              {items.map((i) => (
                <NavLink
                  key={i.to}
                  to={i.to}
                  className={({ isActive }) => `nav-a${isActive ? ' is-on' : ''}`}
                  onClick={(e) => {
                    if (leave.dirty()) {
                      e.preventDefault();
                      void leaveTo(nav, i.to).then(() => onGo?.());
                    } else onGo?.();
                  }}
                >
                  {i.label}
                  {i.badge === 'reports' && !!openReports && (
                    <span className="nav-n" aria-label={`${openReports} ta ochiq`}>
                      {openReports > 99 ? '99+' : openReports}
                    </span>
                  )}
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
        <button type="button" className="me-out" onClick={async () => (await canLeave()) && logout()}>
          Chiqish
        </button>
      </div>
    </>
  );
}

function Layout() {
  const loc = useLocation();
  const [drawer, setDrawer] = useState(false);
  const flush = /^\/tests\/[^/]+/.test(loc.pathname);
  useEffect(() => setDrawer(false), [loc.pathname]);
  return (
    <div className={`shell${flush ? ' shell-flush' : ''}`}>
      <aside className="side">
        <SideNav />
      </aside>
      <header className="topbar">
        <button type="button" className="btn btn-well btn-sm" aria-expanded={drawer} onClick={() => setDrawer(true)}>
          Menyu
        </button>
        <div className="logo logo-sm">
          marra<span>.</span>
        </div>
      </header>
      <Modal open={drawer} onClose={() => setDrawer(false)} side="left" className="drawer">
        <div className="side side-in">
          <SideNav onGo={() => setDrawer(false)} />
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
  const home = NAV.flatMap((s) => s.items).find((i) => can(i.perm))?.to ?? '/dashboard';
  return (
    <Routes>
      <Route path="/login" element={<Navigate to={(loc.state as { from?: string } | null)?.from || home} replace />} />
      <Route element={<Layout />}>
        <Route index element={<Navigate to={home} replace />} />
        <Route path="dashboard" element={<Guard perm="analytics.read"><DashboardPage /></Guard>} />
        <Route path="users" element={<Guard perm="users.read"><UsersPage /></Guard>} />
        <Route path="users/:id" element={<Guard perm="users.read"><UserDetailKeyed /></Guard>} />
        <Route path="payments" element={<Guard perm="users.read"><PaymentsPage /></Guard>} />
        <Route path="tests" element={<Guard perm="content.write"><TestsPage /></Guard>} />
        <Route path="tests/:id" element={<Guard perm="content.write"><EditorKeyed /></Guard>} />
        <Route path="reports" element={<Guard perm="content.write"><ReportsPage /></Guard>} />
        <Route path="ai-generator" element={<Guard perm="content.write"><AiGeneratorPage /></Guard>} />
        <Route path="client-errors" element={<Guard perm="analytics.read"><ClientErrorsPage /></Guard>} />
        <Route path="exams" element={<Guard perm="content.write"><ExamsPage /></Guard>} />
        <Route path="import" element={<Guard perm="content.write"><ImportPage /></Guard>} />
        <Route path="exam-dates" element={<Guard perm="content.write"><ExamDatesPage /></Guard>} />
        <Route path="ai" element={<Guard perm="analytics.read"><AiUsagePage /></Guard>} />
        <Route path="bot" element={<Guard perm="bot.manage"><BotPage /></Guard>} />
        <Route path="settings" element={<Guard perm="settings.manage"><SettingsPage /></Guard>} />
        <Route path="admins" element={<Guard perm="admins.manage"><AdminsPage /></Guard>} />
        <Route path="audit" element={<Guard perm="audit.read"><AuditPage /></Guard>} />
        <Route path="*" element={<Empty hint="Manzil noto'g'ri yoki sahifa ko'chirilgan.">Sahifa topilmadi</Empty>} />
      </Route>
    </Routes>
  );
}
