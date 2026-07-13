import { useNavigate } from 'react-router-dom';

interface Props {
  reportId: string;
  photoUrl: string;
  description: string | null;
  citizenName: string;
  createdAt: string;
  onClose: () => void;
}

export function ReportDetailModal({ reportId, photoUrl, description, citizenName, createdAt, onClose }: Props) {
  const navigate = useNavigate();

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString('es-PE', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  const handleViewOnMap = () => {
    onClose();
    navigate('/reports/map', { state: { focusReportId: reportId } });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box detail-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">Detalles del reporte</h2>
          </div>
          <button onClick={onClose} className="modal-close">&times;</button>
        </div>
        <div className="modal-body">
          <div className="detail-photo-wrapper">
            <img src={photoUrl} alt="Foto del reporte" className="detail-photo" />
          </div>

          <div className="detail-info">
            <div className="detail-section">
              <h3 className="detail-label">Ciudadano</h3>
              <p className="detail-value">{citizenName}</p>
            </div>

            <div className="detail-section">
              <h3 className="detail-label">Fecha de registro</h3>
              <p className="detail-value">{formatDate(createdAt)}</p>
            </div>

            <div className="detail-section">
              <h3 className="detail-label">Descripción</h3>
              <p className="detail-value detail-description">
                {description && description.trim().length > 0
                  ? description
                  : 'Sin descripción.'}
              </p>
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button onClick={handleViewOnMap} className="btn-primary flex-1 justify-center py-3">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
              <path fillRule="evenodd" d="M11.54 22.351l.07.04.028.016a.76.76 0 00.723 0l.028-.015.071-.041a19.743 19.743 0 003.313-2.684C18.406 16.612 20 13.633 20 10.5 20 5.806 16.419 2 12 2S4 5.806 4 10.5c0 3.133 1.594 6.112 4.227 8.667a19.743 19.743 0 003.313 2.684zM12 13.5a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
            </svg>
            Ver en el mapa
          </button>
        </div>
      </div>
    </div>
  );
}
