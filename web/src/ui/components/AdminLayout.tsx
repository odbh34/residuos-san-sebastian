import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import LogoSebastian from '../../assets/images/LOGO-OFICIAL-2048x1439.png';

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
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
      to: '/monitoring',
      label: 'Monitoreo',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
          <path fillRule="evenodd" d="M11.54 22.351l.07.04.028.016a.76.76 0 00.723 0l.028-.015.071-.041a16.975 16.975 0 001.144-.742 19.58 19.58 0 002.683-2.282c1.944-1.99 3.963-4.98 3.963-8.827a8.25 8.25 0 00-16.5 0c0 3.846 2.02 6.837 3.963 8.827a19.58 19.58 0 002.682 2.282 16.975 16.975 0 001.145.742zM12 13.5a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
        </svg>
      ),
    },
    {
      to: '/assignments',
      label: 'Asignaciones',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
          <path d="M4.5 6.375a4.125 4.125 0 118.25 0 4.125 4.125 0 01-8.25 0zM14.25 8.625a3.375 3.375 0 116.75 0 3.375 3.375 0 01-6.75 0zM1.5 19.125a7.125 7.125 0 0114.25 0v.003l-.001.119a.75.75 0 01-.363.63 13.067 13.067 0 01-6.761 1.873c-2.472 0-4.786-.684-6.76-1.873a.75.75 0 01-.364-.63l-.001-.122zM17.25 19.128l-.001.144a2.25 2.25 0 01-.233.96 10.088 10.088 0 005.06-1.01.75.75 0 00.42-.643 4.875 4.875 0 00-6.957-4.611 8.586 8.586 0 011.71 5.157v.003z" />
        </svg>
      ),
    },
    {
      to: '/zones',
      label: 'Zonas',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
          <path d="M10.788 3.21c.448-1.077 1.976-1.077 2.424 0l2.082 5.006 5.404.434c1.164.093 1.636 1.545.749 2.305l-4.117 3.527 1.257 5.273c.271 1.136-.964 2.033-1.96 1.425L12 18.354 7.373 21.18c-.996.608-2.231-.29-1.96-1.425l1.257-5.273-4.117-3.527c-.887-.76-.415-2.212.749-2.305l5.404-.434 2.082-5.005Z" />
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
    {
      to: '/reports',
      label: 'Reportes',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
          <path fillRule="evenodd" d="M5.625 1.5c-1.036 0-1.875.84-1.875 1.875v17.25c0 1.035.84 1.875 1.875 1.875h12.75c1.035 0 1.875-.84 1.875-1.875V12.75A3.75 3.75 0 0016.5 9h-1.875a1.875 1.875 0 01-1.875-1.875V5.25A3.75 3.75 0 009 1.5H5.625zM7.5 15a.75.75 0 01.75-.75h7.5a.75.75 0 010 1.5h-7.5A.75.75 0 017.5 15zm.75 2.25a.75.75 0 000 1.5H12a.75.75 0 000-1.5H8.25z" clipRule="evenodd" />
          <path d="M12.971 1.816A5.23 5.23 0 0114.25 5.25v1.875c0 .207.168.375.375.375h1.875a5.23 5.23 0 013.434 1.279 9.768 9.768 0 00-6.963-6.963z" />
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
              <img src={LogoSebastian} alt="Logo San Sebastián" className="brand-logo" />
              <div>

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
