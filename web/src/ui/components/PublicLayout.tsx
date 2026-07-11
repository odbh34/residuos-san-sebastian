import { Link, Outlet, useLocation } from 'react-router-dom';
import LogoSebastian from '../../assets/images/LOGO-OFICIAL-2048x1439.png';

const navLinks = [
  { to: '/', label: 'Inicio' },
  { to: '/about', label: 'Sobre Nosotros' },
];

export function PublicLayout() {
  const { pathname } = useLocation();

  return (
    <div className="public-shell">
      <nav className="public-navbar">
        <div className="public-navbar-inner">
          <Link to="/" className="public-navbar-brand">
            <img src={LogoSebastian} alt="Municipalidad" className="public-navbar-logo" />
            <div>
              <span className="public-navbar-title">San Sebastián</span>
              <span className="public-navbar-sub">Residuos Sólidos</span>
            </div>
          </Link>

          <div className="public-navbar-links">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`public-nav-link${pathname === link.to ? ' public-nav-link--active' : ''}`}
              >
                {link.label}
              </Link>
            ))}
            <Link to="/login" className="public-nav-login-btn">
              Iniciar Sesión
            </Link>
          </div>
        </div>
      </nav>

      <main className="public-content">
        <Outlet />
      </main>

      <footer className="public-footer">
        <div className="public-footer-inner">
          <div className="public-footer-brand">
            <img src={LogoSebastian} alt="Municipalidad" className="public-footer-logo" />
            <div>
              <p className="public-footer-name">Municipalidad Distrital de San Sebastián</p>
              <p className="public-footer-desc">Sistema de Recolección de Residuos Sólidos</p>
            </div>
          </div>
          <div className="public-footer-links">
            <Link to="/" className="public-footer-link">Inicio</Link>
            <Link to="/about" className="public-footer-link">Sobre Nosotros</Link>
            <Link to="/privacy" className="public-footer-link">Política de Privacidad</Link>
          </div>
          <p className="public-footer-copy">Cusco, Perú — {new Date().getFullYear()}</p>
        </div>
      </footer>
    </div>
  );
}
