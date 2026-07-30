import bgImage from '../../assets/images/san_sebas.png';
import qrImage from '../../assets/images/qr-app.png';

const features = [
  {
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="feature-icon">
        <path d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
        <path d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z" />
      </svg>
    ),
    title: 'Zonas de Recolección',
    desc: 'Gestión georreferenciada de las 17 zonas del distrito con horarios y turnos de recolección.',
  },
  {
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="feature-icon">
        <path d="M3.375 4.5C2.339 4.5 1.5 5.34 1.5 6.375V19.5c0 1.035.84 1.875 1.875 1.875h17.25c1.035 0 1.875-.84 1.875-1.875V6.375c0-1.036-.84-1.875-1.875-1.875H3.375ZM21 9.75A.75.75 0 0 0 21 12H3a.75.75 0 0 0 0-.75H21Z" />
      </svg>
    ),
    title: 'Rutas y Paradas',
    desc: 'Planificación de rutas diarias con paradas geolocalizadas y seguimiento en tiempo real.',
  },
  {
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="feature-icon">
        <path fillRule="evenodd" d="M4.5 2.25a.75.75 0 0 0 0 1.5v16.5h-.75a.75.75 0 0 0 0 1.5h16.5a.75.75 0 0 0 0-1.5h-.75V3.75a.75.75 0 0 0 0-1.5h-15ZM9 6a.75.75 0 0 0 0 1.5h1.5a.75.75 0 0 0 0-1.5H9Zm-.75 3.75A.75.75 0 0 1 9 9h1.5a.75.75 0 0 1 0 1.5H9a.75.75 0 0 1-.75-.75ZM9 12a.75.75 0 0 0 0 1.5h1.5a.75.75 0 0 0 0-1.5H9Zm3.75-5.25A.75.75 0 0 1 13.5 6H15a.75.75 0 0 1 0 1.5h-1.5a.75.75 0 0 1-.75-.75ZM13.5 9a.75.75 0 0 0 0 1.5H15A.75.75 0 0 0 15 9h-1.5Zm-.75 3.75a.75.75 0 0 1 .75-.75H15a.75.75 0 0 1 0 1.5h-1.5a.75.75 0 0 1-.75-.75ZM9 19.5v-2.25a.75.75 0 0 1 .75-.75h4.5a.75.75 0 0 1 .75.75v2.25a.75.75 0 0 1-.75.75h-4.5A.75.75 0 0 1 9 19.5Z" clipRule="evenodd" />
      </svg>
    ),
    title: 'Operadores',
    desc: 'Asignación y monitoreo de operadores en cada ruta con control de inicio y fin de jornada.',
  },
  {
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="feature-icon">
        <path fillRule="evenodd" d="M5.625 1.5c-1.036 0-1.875.84-1.875 1.875v17.25c0 1.035.84 1.875 1.875 1.875h12.75c1.035 0 1.875-.84 1.875-1.875V12.75A3.75 3.75 0 0 0 16.5 9h-1.875a1.875 1.875 0 0 1-1.875-1.875V5.25A3.75 3.75 0 0 0 9 1.5H5.625ZM7.5 15a.75.75 0 0 1 .75-.75h7.5a.75.75 0 0 1 0 1.5h-7.5A.75.75 0 0 1 7.5 15Zm.75 2.25a.75.75 0 0 0 0 1.5H12a.75.75 0 0 0 0-1.5H8.25Z" clipRule="evenodd" />
      </svg>
    ),
    title: 'Reportes Ciudadanos',
    desc: 'Los vecinos reportan incidencias de recolección con foto y ubicación desde la app móvil.',
  },
];

export function HomePage() {
  return (
    <div className="home-page">
      {/* ─── Hero ─── */}
      <section className="home-hero" style={{ backgroundImage: `url(${bgImage})` }}>
        <div className="home-hero-overlay" />
        <div className="home-hero-content">
          <p className="home-hero-sub">Municipalidad Distrital de</p>
          <h1 className="home-hero-title">San Sebastián</h1>
          <div className="home-hero-divider" />
          <p className="home-hero-desc">Sistema Inteligente de Recolección de Residuos Sólidos</p>
          <p className="home-hero-location">Cusco, Perú</p>
        </div>

        {/* QR + Botón descarga */}
        <div className="home-hero-download">
          <img src={qrImage} alt="QR Descargar App" className="home-hero-qr" />
          <div className="home-hero-download-text">
            <p className="home-hero-download-label">Descarga nuestra app</p>
            <a href="https://drive.google.com/file/d/1VPimg1o85BDPtu5FpQOBDO25xjh5yN2m/view?usp=drive_link" className="home-hero-btn">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                <path d="M10.5 18.75a.75.75 0 0 0 0 1.5h3a.75.75 0 0 0 0-1.5h-3Z" />
                <path fillRule="evenodd" d="M10.5 2.25a5.25 5.25 0 0 0-5.25 5.25v9a5.25 5.25 0 0 0 5.25 5.25h3a5.25 5.25 0 0 0 5.25-5.25v-9a5.25 5.25 0 0 0-5.25-5.25h-3Zm3.75 11.5a.75.75 0 0 1-.75.75h-6a.75.75 0 0 1 0-1.5h6a.75.75 0 0 1 .75.75Z" />
              </svg>
              Descargar App
            </a>
          </div>
        </div>
      </section>

      {/* ─── Features ─── */}
      <section className="home-features">
        <div className="home-features-inner">
          <h2 className="home-features-title">Nuestro Sistema</h2>
          <p className="home-features-sub">
            Una plataforma completa para la gestión eficiente de residuos sólidos en el distrito
          </p>
          <div className="home-features-grid">
            {features.map((f) => (
              <div key={f.title} className="home-feature-card">
                <div className="home-feature-icon-wrap">{f.icon}</div>
                <h3 className="home-feature-card-title">{f.title}</h3>
                <p className="home-feature-card-desc">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
