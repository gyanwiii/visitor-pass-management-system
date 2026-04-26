import React from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';

function getUser() {
  try { return JSON.parse(localStorage.getItem('user') || '{}'); } catch { return {}; }
}

const NAV = [
  { path: '/dashboard',    label: 'Dashboard',    roles: ['admin','security','employee','visitor'] },
  { path: '/visitors',     label: 'Visitors',     roles: ['admin','security','employee'] },
  { path: '/appointments', label: 'Appointments', roles: ['admin','security','employee'] },
  { path: '/passes',       label: 'Passes',       roles: ['admin','security'] },
  { path: '/my-passes',    label: 'My Passes',    roles: ['visitor'] },
  { path: '/logs',         label: 'Check Logs',   roles: ['admin','security'] },
  { path: '/reports',      label: 'Reports',      roles: ['admin','security'] },
];

export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const user     = getUser();

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const visibleNav = NAV.filter(n => n.roles.includes(user.role));

  const current = NAV.find(n => location.pathname.startsWith(n.path));

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <h2>Visitor Pass System</h2>
        </div>

        <nav className="sidebar-nav">
          {visibleNav.map(n => (
            <NavLink
              key={n.path}
              to={n.path}
              className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
            >
              <span className="icon">{n.icon}</span>
              {n.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-info">
            <strong>{user.name}</strong>
            <span className={`badge badge-${user.role}`} style={{ width: '40%', justifyContent: 'center' }}>{user.role}</span>
          </div>
          <button className="btn btn-secondary btn-sm" style={{ width: '100%', justifyContent: 'center' }} onClick={logout}>
            Sign out
          </button>
        </div>
      </aside>

      <div className="main-content">
        <header className="topbar">
          <h1>{current?.label || 'Dashboard'}</h1>
        </header>
        <main className="page-body">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
