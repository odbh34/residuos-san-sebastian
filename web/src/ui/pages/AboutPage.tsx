import bgImage from '../../assets/images/san_sebas.png';

export function AboutPage() {
  return (
    <div className="about-page">
      {/* ─── Header ─── */}
      <section className="about-header" style={{ backgroundImage: `url(${bgImage})` }}>
        <div className="about-header-overlay" />
        <div className="about-header-content">
          <h1 className="about-header-title">Sobre Nosotros</h1>
          <p className="about-header-sub">
            Conoce más sobre la Municipalidad Distrital de San Sebastián y nuestro proyecto
          </p>
        </div>
      </section>

      <div className="about-body">
        {/* ─── Municipalidad ─── */}
        <section className="about-section">
          <h2 className="about-section-title">Municipalidad Distrital de San Sebastián</h2>
          <p className="about-text">
            San Sebastián es uno de los distritos más importantes del Cusco, Perú. Nuestra
            municipalidad trabaja constantemente para mejorar la calidad de vida de sus
            habitantes a través de servicios públicos eficientes y modernos.
          </p>
          <p className="about-text">
            El distrito cuenta con una rica historia y tradición, y actualmente enfrenta
            el desafío de gestionar adecuadamente los residuos sólidos urbanos en beneficio
            del medio ambiente y la salud pública.
          </p>
        </section>

        {/* ─── Proyecto ─── */}
        <section className="about-section">
          <h2 className="about-section-title">El Proyecto</h2>
          <p className="about-text">
            El <strong>Sistema Inteligente de Recolección de Residuos Sólidos Segregados</strong> es
            una plataforma tecnológica integral que optimiza la gestión de rutas de recolección
            en todo el distrito.
          </p>
          <p className="about-text">
            Desarrollado con tecnología moderna, el sistema permite la planificación de rutas,
            la asignación de operadores, el monitoreo en tiempo real y la participación
            ciudadana a través de reportes y consultas desde la aplicación móvil.
          </p>
        </section>

        {/* ─── Misión y Visión ─── */}
        <div className="about-grid">
          <section className="about-card">
            <div className="about-card-icon">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8">
                <path d="M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001Z" />
              </svg>
            </div>
            <h3 className="about-card-title">Misión</h3>
            <p className="about-card-text">
              Brindar un servicio de recolección de residuos eficiente, sostenible y
              transparente que contribuya al cuidado del medio ambiente y la salud de
              los ciudadanos de San Sebastián.
            </p>
          </section>

          <section className="about-card">
            <div className="about-card-icon">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8">
                <path d="M12 2.25a.75.75 0 01.75.75v.756a49.106 49.106 0 019.152 1 .75.75 0 01-.152 1.485 47.556 47.556 0 00-6.233-.738A.75.75 0 0115 4.5a47.66 47.66 0 00-6 0 .75.75 0 01-.729-.802 47.534 47.534 0 00-6.22.738.75.75 0 01-.152-1.485 49.106 49.106 0 019.152-1V3a.75.75 0 01.75-.75zm4.612 8.632a.75.75 0 01.23.553l-.023 2.172 1.982-.423a.75.75 0 01.527 1.443l-2.75.587a.75.75 0 01-.872-.65l-.574-3.444a.75.75 0 011.48-.238zm-9.224 0a.75.75 0 011.48.238l-.574 3.444a.75.75 0 01-.872.65l-2.75-.587a.75.75 0 01.527-1.443l1.982.423-.023-2.172a.75.75 0 01.23-.553zM21.68 16.585a.75.75 0 01.096.707c-.495 1.126-1.284 2.07-2.262 2.79a.75.75 0 01-.852-1.233 5.243 5.243 0 001.522-1.88.75.75 0 011.496.616zM3.596 16.585a.75.75 0 011.496-.616 5.243 5.243 0 001.522 1.88.75.75 0 01-.852 1.233 6.739 6.739 0 01-2.262-2.79.75.75 0 01.096-.707z" />
              </svg>
            </div>
            <h3 className="about-card-title">Visión</h3>
            <p className="about-card-text">
              Ser un referente en la gestión de residuos sólidos a nivel regional,
              mediante la innovación tecnológica y la participación activa de la
              comunidad, construyendo un distrito más limpio y sostenible.
            </p>
          </section>
        </div>

        {/* ─── Datos del Distrito ─── */}
        <section className="about-section">
          <h2 className="about-section-title">San Sebastián en Cifras</h2>
          <div className="about-stats">
            <div className="about-stat">
              <span className="about-stat-number">17</span>
              <span className="about-stat-label">Zonas de Recolección</span>
            </div>
            <div className="about-stat">
              <span className="about-stat-number">3</span>
              <span className="about-stat-label">Turnos Diarios</span>
            </div>
            <div className="about-stat">
              <span className="about-stat-number">3</span>
              <span className="about-stat-label">Roles de Usuario</span>
            </div>
            <div className="about-stat">
              <span className="about-stat-number">App</span>
              <span className="about-stat-label">Móvil + Web</span>
            </div>
          </div>
        </section>

        {/* ─── Contacto ─── */}
        <section className="about-section about-section--last">
          <h2 className="about-section-title">Contacto</h2>
          <p className="about-text">
            Municipalidad Distrital de San Sebastián<br />
            Cusco, Perú
          </p>
          <p className="about-text about-text--muted">
            Para más información, consulte nuestra página de
            Política de Privacidad.
          </p>
        </section>
      </div>
    </div>
  );
}
