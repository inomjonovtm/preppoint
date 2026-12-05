import { Navigate, NavLink, Outlet, Route, Routes, useLocation, useParams } from 'react-router-dom';
import type { AdminPermission } from '@marra/shared';
import { useAuth } from './auth';
import { Button, Spinner } from './ui';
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

const NAV: { sec: string; items: { to: string; label: string; perm: AdminPermission }[] }[] = [
  { sec: 'Umumiy', items: [{ to: '/dashboard', label: 'Dashboard', perm: 'analytics.read' }] },
  {
    sec: 'Foydalanuvchilar',
    items: [
      { to: '/users', label: 'Foydalanuvchilar', perm: 'users.read' },
      { to: '/payments', label: "To'lovlar", perm: 'users.read' },
    ],
  },
  {
    sec: 'Kontent',
    items: [
      { to: '/tests', label: 'Testlar', perm: 'content.write' },
      { to: '/exams', label: 'Fanlar va mavzular', perm: 'content.write' },
      { to: '/import', label: 'Import', perm: 'content.write' },
      { to: '/exam-dates', label: 'Imtihon sanalari', perm: 'content.write' },
    ],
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

function Layout() {
  const { me, can, logout } = useAuth();
  return (
    <div className="shell">
      <nav className="side">
        <div className="logo">
          marra<span>.</span>
        </div>
        {NAV.map((s) => {
          const items = s.items.filter((i) => can(i.perm));
          if (!items.length) return null;
          return (
            <div key={s.sec}>
              <div className="nav-sec">{s.sec}</div>
              {items.map((i) => (
                <NavLink key={i.to} to={i.to} className={({ isActive }) => `nav-a${isActive ? ' active' : ''}`}>
                  {i.label}
                </NavLink>
              ))}
            </div>
          );
        })}
        <div className="grow" />
        <div className="small mut" style={{ padding: '12px 12px 6px' }}>
          {me?.name} · {me?.role}
        </div>
        <Button kind="ghost" small onClick={logout}>
          Chiqish
        </Button>
      </nav>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}

function Guard({ perm, children }: { perm: AdminPermission; children: JSX.Element }) {
  const { can } = useAuth();
  return can(perm) ? children : <div className="alert">Bu bo'lim uchun ruxsat yo'q</div>;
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
        <Route path="exams" element={<Guard perm="content.write"><ExamsPage /></Guard>} />
        <Route path="import" element={<Guard perm="content.write"><ImportPage /></Guard>} />
        <Route path="exam-dates" element={<Guard perm="content.write"><ExamDatesPage /></Guard>} />
        <Route path="ai" element={<Guard perm="analytics.read"><AiUsagePage /></Guard>} />
        <Route path="bot" element={<Guard perm="bot.manage"><BotPage /></Guard>} />
        <Route path="settings" element={<Guard perm="settings.manage"><SettingsPage /></Guard>} />
        <Route path="admins" element={<Guard perm="admins.manage"><AdminsPage /></Guard>} />
        <Route path="audit" element={<Guard perm="audit.read"><AuditPage /></Guard>} />
        <Route path="*" element={<div className="alert">Sahifa topilmadi</div>} />
      </Route>
    </Routes>
  );
}
