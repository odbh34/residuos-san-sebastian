import { useEffect, useState } from 'react';
import { routeRepository } from '../../infrastructure/repositories';
import { getAssignmentHistoryForRoute } from '../../application/use-cases/route.use-cases';
import type { AssignmentHistoryEntry } from '../../application/ports/IRouteRepository';

const fetchHistory = getAssignmentHistoryForRoute(routeRepository);

interface Props {
  routeId: string;
  routeName: string;
  onClose: () => void;
}

export function AssignmentHistoryModal({ routeId, routeName, onClose }: Props) {
  const [history, setHistory] = useState<AssignmentHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await fetchHistory(routeId);
        setHistory(data);
      } catch {
        setHistory([]);
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [routeId]);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box history-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">Historial de asignaciones</h2>
            <p className="modal-subtitle">{routeName}</p>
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
              No hay registros de asignaciones para esta ruta.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="table-head-cell">Operador</th>
                    <th className="table-head-cell">Acción</th>
                    <th className="table-head-cell">Fecha</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((entry) => (
                    <tr key={entry.id} className="table-row">
                      <td className="table-cell font-semibold text-gray-700">
                        {entry.operatorName}
                      </td>
                      <td className="table-cell">
                        <span className={`badge ${entry.type === 'route_assigned' ? 'badge--progress' : 'badge--pending'}`}>
                          <span className="badge-dot" />
                          {entry.type === 'route_assigned' ? 'Asignación' : 'Desasignación'}
                        </span>
                      </td>
                      <td className="table-cell text-gray-500 text-sm font-medium">
                        {new Date(entry.date).toLocaleDateString('es-PE', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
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
