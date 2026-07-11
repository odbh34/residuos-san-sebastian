import bgImage from '../../assets/images/san_sebas.png';

export function PrivacyPage() {
  return (
    <div className="privacy-page">
      {/* ─── Header ─── */}
      <section className="privacy-header" style={{ backgroundImage: `url(${bgImage})` }}>
        <div className="privacy-header-overlay" />
        <div className="privacy-header-content">
          <h1 className="privacy-header-title">Política de Privacidad</h1>
          <p className="privacy-header-sub">
            Información sobre el tratamiento de datos personales en el Sistema de Recolección de Residuos Sólidos
          </p>
        </div>
      </section>

      <div className="privacy-body">
        <div className="privacy-meta">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="privacy-meta-icon">
            <path d="M12.75 12.75a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0ZM7.5 15.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5ZM8.25 17.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0ZM9.75 15.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5ZM10.5 17.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0ZM12 15.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5ZM12.75 17.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0ZM14.25 15.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5ZM15 17.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0ZM16.5 15.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5ZM15 12.75a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0ZM16.5 13.5a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Z" />
            <path fillRule="evenodd" d="M6.75 2.25A.75.75 0 0 1 7.5 3v1.5h9V3A.75.75 0 0 1 18 3v1.5h.75a3 3 0 0 1 3 3v11.25a3 3 0 0 1-3 3H5.25a3 3 0 0 1-3-3V7.5a3 3 0 0 1 3-3H6V3a.75.75 0 0 1 .75-.75Zm13.5 9a1.5 1.5 0 0 0-1.5-1.5H5.25a1.5 1.5 0 0 0-1.5 1.5v7.5a1.5 1.5 0 0 0 1.5 1.5h13.5a1.5 1.5 0 0 0 1.5-1.5v-7.5Z" clipRule="evenodd" />
          </svg>
          <span>Última actualización: julio de 2026</span>
        </div>

        <section className="privacy-section">
          <h2 className="privacy-section-title">1. Introducción</h2>
          <p className="privacy-text">
            La Municipalidad Distrital de San Sebastián, en adelante "la Municipalidad",
            se compromete a proteger la privacidad de los datos personales de los
            ciudadanos que utilizan el Sistema de Recolección de Residuos Sólidos, en
            cumplimiento de la <strong>Ley N.° 29733 — Ley de Protección de Datos Personales</strong>
            y su Reglamento aprobado por Decreto Supremo N.° 003-2013-JUS.
          </p>
        </section>

        <section className="privacy-section">
          <h2 className="privacy-section-title">2. Datos que Recopilamos</h2>
          <p className="privacy-text">
            Para el funcionamiento del sistema, podemos recopilar la siguiente información:
          </p>
          <ul className="privacy-list">
            <li>Nombre completo y correo electrónico</li>
            <li>Documento Nacional de Identidad (DNI)</li>
            <li>Ubicación geográfica para la gestión de rutas y reportes</li>
            <li>Fotografías proporcionadas voluntariamente en reportes ciudadanos</li>
            <li>Información de inicio de sesión y actividad en la plataforma</li>
          </ul>
        </section>

        <section className="privacy-section">
          <h2 className="privacy-section-title">3. Finalidad del Tratamiento</h2>
          <p className="privacy-text">
            Los datos personales recopilados serán utilizados exclusivamente para:
          </p>
          <ul className="privacy-list">
            <li>Gestionar el servicio de recolección de residuos sólidos</li>
            <li>Asignar rutas y operadores de recolección</li>
            <li>Recibir y dar seguimiento a reportes ciudadanos</li>
            <li>Enviar notificaciones sobre el estado de las rutas y reportes</li>
            <li>Mejorar la calidad del servicio municipal</li>
          </ul>
        </section>

        <section className="privacy-section">
          <h2 className="privacy-section-title">4. Almacenamiento y Seguridad</h2>
          <p className="privacy-text">
            Los datos personales se almacenan en servidores seguros con acceso
            restringido únicamente al personal autorizado de la Municipalidad.
            Se implementan medidas de seguridad técnicas y organizativas para
            proteger la información contra accesos no autorizados, pérdida o
            uso indebido.
          </p>
        </section>

        <section className="privacy-section">
          <h2 className="privacy-section-title">5. Derechos del Titular</h2>
          <p className="privacy-text">
            De conformidad con la Ley N.° 29733, usted tiene derecho a:
          </p>
          <ul className="privacy-list">
            <li><strong>Información:</strong> Conocer si sus datos están siendo tratados</li>
            <li><strong>Acceso:</strong> Acceder a sus datos personales almacenados</li>
            <li><strong>Rectificación:</strong> Solicitar la corrección de datos inexactos</li>
            <li><strong>Cancelación:</strong> Solicitar la eliminación de sus datos</li>
            <li><strong>Oposición:</strong> Oponerse al tratamiento de sus datos</li>
          </ul>
          <p className="privacy-text">
            Para ejercer estos derechos, puede presentar una solicitud en la
            oficina de la Municipalidad Distrital de San Sebastián — Cusco, Perú.
          </p>
        </section>

        <section className="privacy-section">
          <h2 className="privacy-section-title">6. Datos de Ubicación</h2>
          <p className="privacy-text">
            La aplicación puede solicitar acceso a la ubicación del dispositivo
            para funciones específicas como reportar incidencias o visualizar
            rutas cercanas. Esta información se utiliza únicamente durante el
            uso activo de la funcionalidad y no se almacena de forma continua.
            El ciudadano puede denegar el permiso de ubicación en cualquier
            momento desde la configuración de su dispositivo.
          </p>
        </section>

        <section className="privacy-section">
          <h2 className="privacy-section-title">7. Cambios a esta Política</h2>
          <p className="privacy-text">
            La Municipalidad se reserva el derecho de actualizar esta política
            de privacidad en cualquier momento. Los cambios serán notificados
            a través de la plataforma y entrarán en vigor inmediatamente después
            de su publicación.
          </p>
        </section>

        <section className="privacy-section privacy-section--last">
          <h2 className="privacy-section-title">8. Contacto</h2>
          <p className="privacy-text">
            Si tiene preguntas sobre esta política de privacidad, puede
            contactarnos en nuestras oficinas ubicadas en el distrito de
            San Sebastián, Cusco, Perú.
          </p>
        </section>
      </div>
    </div>
  );
}
