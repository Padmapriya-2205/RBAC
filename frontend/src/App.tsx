import { NavLink, Route, Routes } from 'react-router-dom';
import { AuthorizationPage } from './pages/AuthorizationPage';
import { DashboardPage } from './pages/DashboardPage';
import { ModulesPage } from './pages/ModulesPage';
import { PermissionsPage } from './pages/PermissionsPage';
import { RolesPage } from './pages/RolesPage';
import { UsersPage } from './pages/UsersPage';

const navigation = [
  ['/', 'Dashboard'],
  ['/users', 'Users'],
  ['/roles', 'Roles'],
  ['/modules', 'Modules'],
  ['/permissions', 'Permissions'],
  ['/authorization', 'Authorization tester'],
];

export function App() {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">R</span>
          <div>
            <strong>RBAC</strong>
            <small>Control room</small>
          </div>
        </div>
        <nav aria-label="Main navigation">
          {navigation.map(([to, label]) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <p className="sidebar-note">
          Development app · permissions are enforced by the API
        </p>
      </aside>
      <main className="main-content">
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/users" element={<UsersPage />} />
          <Route path="/roles" element={<RolesPage />} />
          <Route path="/modules" element={<ModulesPage />} />
          <Route path="/permissions" element={<PermissionsPage />} />
          <Route path="/authorization" element={<AuthorizationPage />} />
        </Routes>
      </main>
    </div>
  );
}
