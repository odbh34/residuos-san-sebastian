import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import LogoSebastian from '../../assets/images/LOGO-OFICIAL-2048x1439.png';
import LogoAmbiente from '../../assets/images/LOGO-MEDIO-AMBIENTE-1100x1100.png';
import bgImage from '../../assets/images/san_sebas.png';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al iniciar sesión');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-card-image" style={{ backgroundImage: `url(${bgImage})` }}>
          <div className="login-card-image-overlay" />
          <div className="login-card-image-content">
            <p className="login-card-image-sub">Municipalidad Distrital de</p>
            <h2 className="login-card-image-title">San Sebastián</h2>
            <div className="login-card-image-divider" />
            <p className="login-card-image-desc">
              Sistema de Recolección de Residuos Sólidos
            </p>
            <p className="login-card-image-location">Cusco, Perú</p>
          </div>
        </div>

        <div className="login-card-form">
          <div className="login-logos">
            <img src={LogoSebastian} alt="Municipalidad" className="login-logo-main" />
            <div className="login-logo-divider" />
            <img src={LogoAmbiente} alt="Medio Ambiente" className="login-logo-sec" />
          </div>

          <h1 className="login-title">Iniciar sesión</h1>
          <p className="login-subtitle">Panel Administrativo Municipal</p>

          {error && <div className="login-error">{error}</div>}

          <form onSubmit={handleSubmit} className="login-form">
            <div className="login-field">
              <label className="login-label">Correo electrónico</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="login-input"
                placeholder="admin@sansebastian.gob.pe"
                required
                autoComplete="email"
              />
            </div>

            <div className="login-field">
              <label className="login-label">Contraseña</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="login-input"
                placeholder="Ingrese su contraseña"
                required
                autoComplete="current-password"
              />
            </div>

            <button type="submit" disabled={loading} className="login-btn">
              {loading ? 'Iniciando sesión...' : 'Iniciar sesión'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
