import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    {
      to: '/dashboard',
      label: 'Dashboard',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
          <path d="M3 3h8v8H3V3zm10 0h8v8h-8V3zM3 13h8v8H3v-8zm10 0h8v8h-8v-8z" />
        </svg>
      ),
    },
    {
      to: '/routes',
      label: 'Rutas',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
          <path d="m10.024 16.945.011.008c.616.486 1.455.518 2.052.053l.006-.005 5.568-4.331-7.637-6.01-5.568 4.331a1.272 1.272 0 0 0-.001 2.022l5.569 3.932zm-2.091 1.626 5.569 3.931c.617.487 1.455.519 2.052.054a1.266 1.266 0 0 0 .007-.005l5.568-4.331-7.637-6.01-5.559 4.361zm1.003-8.835 7.637 6.01 5.569-4.33a1.27 1.27 0 0 0-.001-2.023L16.573 5.46a1.276 1.276 0 0 0-2.058-.049l-5.584 4.325z" />
        </svg>
      ),
    },
    {
      to: '/users',
      label: 'Usuarios',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
          <path d="M16.5 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM18 11.25c.012 0 .024 0 .036.001A4.5 4.5 0 0 1 22.5 15.75c0 .328-.035.649-.102.958a7.487 7.487 0 0 0-5.719-2.939 5.969 5.969 0 0 0-.414-2.316A5.992 5.992 0 0 0 18 11.25zM12 9.75c1.243 0 2.25-1.007 2.25-2.25S13.243 5.25 12 5.25 9.75 6.257 9.75 7.5s1.007 2.25 2.25 2.25zM7.5 13.5A7.5 7.5 0 0 0 0 21h15a7.5 7.5 0 0 0-7.5-7.5z" />
        </svg>
      ),
    },
  ];

  return (
    <div className="admin-shell">
      <aside className="sidebar">
        <div>
          {/* Header */}
          <div className="sidebar-brand">
            <div className="flex items-center gap-3">
              <div className="brand-logo">♻️</div>
              <div>
                <h1 className="brand-title">San Sebastián</h1>
                <p className="brand-subtitle">Residuos Sólidos</p>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="sidebar-nav space-y-2">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `sidebar-nav-link${isActive ? ' sidebar-nav-link--active' : ''}`
                }
              >
                <span className="nav-icon">{item.icon}</span>
                <span className="nav-label">{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        {/* User profile & Logout */}
        <div className="sidebar-footer">
          <div className="user-profile">
            <div className="user-avatar">
              {user?.name?.charAt(0).toUpperCase() ?? 'A'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="user-name">{user?.name ?? 'Administrador'}</p>
              <p className="user-email">{user?.email ?? 'admin@sansebastian.gob.pe'}</p>
            </div>
          </div>
          <button onClick={handleLogout} className="logout-btn">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15M12 9l-3 3m0 0 3 3m-3-3h12.75" />
            </svg>
            Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="main-content">
        <div className="focus:outline-none">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
