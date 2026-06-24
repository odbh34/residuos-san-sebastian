import { useEffect, useState } from 'react';
import axiosClient from '../../infrastructure/http/axiosClient';

interface StatusLogEntry {
  id: string;
  reportId: string;
  previousStatus: string | null;
  newStatus: string;
  changedBy: string;
  createdAt: string;
}

const STATUS_LABEL: Record<string, string> = {
  pendiente: 'Pendiente',
  en_proceso: 'En Proceso',
  resuelto: 'Resuelto',
};

interface Props {
  reportId: string;
  citizenName: string;
  onClose: () => void;
}

export function StatusHistoryModal({ reportId, citizenName, onClose }: Props) {
  const [history, setHistory] = useState<StatusLogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const { data } = await axiosClient.get<StatusLogEntry[]>(`/reports/${reportId}/status-history`);
        setHistory(data);
      } catch {
        setHistory([]);
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [reportId]);

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString('es-PE', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box history-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">Historial de estados</h2>
            <p className="modal-subtitle">{citizenName}</p>
          </div>
          <button onClick={onClose} className="modal-close">&times;</button>
        </div>
        <div className="modal-body">
          {loading ? (
            <div className="spinner-container">
              <div className="spinner" />
              <p className="text-sm text-gray-500 mt-3">Cargando historial...</p>
            </div>
          ) : history.length === 0 ? (
            <div className="text-center py-8 text-gray-400 font-semibold text-sm">
              No hay registros de cambios de estado para este reporte.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="table-head-cell">Estado Anterior</th>
                    <th className="table-head-cell">Nuevo Estado</th>
                    <th className="table-head-cell">Fecha</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((entry) => (
                    <tr key={entry.id} className="table-row">
                      <td className="table-cell font-semibold text-gray-700">
                        {entry.previousStatus ? (
                          <span className={`badge ${entry.previousStatus === 'pendiente' ? 'badge--pending' : entry.previousStatus === 'en_proceso' ? 'badge--progress' : 'badge--done'}`}>
                            <span className="badge-dot" />
                            {STATUS_LABEL[entry.previousStatus]}
                          </span>
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </td>
                      <td className="table-cell">
                        <span className={`badge ${entry.newStatus === 'pendiente' ? 'badge--pending' : entry.newStatus === 'en_proceso' ? 'badge--progress' : 'badge--done'}`}>
                          <span className="badge-dot" />
                          {STATUS_LABEL[entry.newStatus]}
                        </span>
                      </td>
                      <td className="table-cell text-gray-500 text-sm font-medium">
                        {formatDate(entry.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button onClick={onClose} className="btn-primary flex-1 justify-center py-3">
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
