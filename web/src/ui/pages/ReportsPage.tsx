import { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Report, ReportStatus } from '../../domain/report';
import type { User } from '../../domain/user';
import axiosClient from '../../infrastructure/http/axiosClient';
import { StatusHistoryModal } from '../components/StatusHistoryModal';

const STATUS_LABEL: Record<ReportStatus, string> = {
  pendiente: 'Pendiente',
  en_proceso: 'En Proceso',
  resuelto: 'Resuelto',
};

const STATUS_MOD: Record<ReportStatus, string> = {
  pendiente: 'badge--pending',
  en_proceso: 'badge--progress',
  resuelto: 'badge--done',
};

const STATUS_OPTIONS: ReportStatus[] = ['pendiente', 'en_proceso', 'resuelto'];

export function ReportsPage() {
  const navigate = useNavigate();
  const [reports, setReports] = useState<Report[]>([]);
  const [citizens, setCitizens] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [historyReportId, setHistoryReportId] = useState<string | null>(null);
  const [historyCitizenName, setHistoryCitizenName] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [reportsRes, usersRes] = await Promise.all([
        axiosClient.get<Report[]>('/reports'),
        axiosClient.get<User[]>('/users'),
      ]);
      setReports(reportsRes.data);
      setCitizens(usersRes.data.filter((u) => u.role === 'citizen'));
    } catch (err) {
      console.error('Error al cargar reportes:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const getCitizenName = (citizenId: string) =>
    citizens.find((c) => c.id === citizenId)?.name ?? 'Ciudadano desconocido';

  const filteredReports = useMemo(() => {
    return reports.filter((report) => {
      const citizenName = getCitizenName(report.citizenId).toLowerCase();
      const matchesSearch = citizenName.includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === 'all' || report.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [reports, searchTerm, statusFilter, citizens]);

  const handleStatusChange = async (id: string, newStatus: ReportStatus) => {
    setUpdatingId(id);
    try {
      await axiosClient.patch(`/reports/${id}/status`, { status: newStatus });
      setReports((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: newStatus } : r)),
      );
    } catch {
      alert('Error al actualizar el estado. Inténtalo de nuevo.');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="reports-page">
      <div className="reports-header">
        <div>
          <h1>Reportes Ciudadanos</h1>
          <p>Gestiona los reportes realizados por los ciudadanos del distrito.</p>
        </div>
        <button onClick={() => navigate('/reports/map')} className="btn-secondary">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
            <path fillRule="evenodd" d="M8.161 2.58a1.875 1.875 0 011.678 0l4.993 2.498c.106.052.23.052.336 0l3.869-1.935A1.875 1.875 0 0120.5 4.82V12.07c0 .537-.27 1.03-.712 1.3l-3.87 1.935a1.867 1.867 0 01-1.678 0L9.247 13.307a1.875 1.875 0 00-1.678 0L4.5 15.37V5.87c0-.538.27-1.03.712-1.3l2.95-1.99z" clipRule="evenodd" />
            <path d="M3.75 17.538l2.545-1.698a3.375 3.375 0 013.022-.326l2.836 1.418c.234.117.505.117.739 0l2.541-1.27a3.369 3.369 0 013.067.102l2.5 1.5v-9.32a.75.75 0 00-.364-.637l-1.522-.912v9.996a.75.75 0 01-.364.637l-2.083 1.248a3.374 3.374 0 01-3.022.127l-2.836-1.418a.375.375 0 00-.368 0l-2.542 1.27a3.375 3.375 0 01-3.11.01l-.089-.053v-9.2l-1.5.862v9.596c0 .235.118.456.31.578z" />
          </svg>
          Ver mapa de reportes
        </button>
      </div>

      <div className="reports-content">
        <div className="filters-bar">
          <div className="filters-inputs">
            <div className="search-wrapper">
              <span className="search-icon">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                  <path fillRule="evenodd" d="M10.5 3.75a6.75 6.75 0 100 13.5 6.75 6.75 0 000-13.5zM2.25 10.5a8.25 8.25 0 1114.59 5.28l4.69 4.69a.75.75 0 11-1.06 1.06l-4.69-4.69A8.25 8.25 0 012.25 10.5z" clipRule="evenodd" />
                </svg>
              </span>
              <input
                type="text"
                placeholder="Buscar por ciudadano..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="form-input"
              />
            </div>
            <div className="filter-select-wrap">
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="form-select">
                <option value="all">Todos los estados</option>
                <option value="pendiente">Pendientes</option>
                <option value="en_proceso">En Proceso</option>
                <option value="resuelto">Resueltos</option>
              </select>
            </div>
          </div>
          <div className="filters-count">Mostrando {filteredReports.length} de {reports.length} reportes</div>
        </div>

        {loading ? (
          <div className="card">
            <div className="spinner-container">
              <div className="spinner" />
              <p>Cargando reportes...</p>
            </div>
          </div>
        ) : filteredReports.length === 0 ? (
          <div className="card mx-auto mt-6 max-w-xl">
            <div className="empty-state">
              <div className="empty-icon">📋</div>
              <h3>No se encontraron reportes</h3>
              <p>Los ciudadanos aún no han realizado reportes, o intenta cambiar los filtros.</p>
            </div>
          </div>
        ) : (
          <div className="data-table-wrapper">
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="table-head-cell">Nro</th>
                    <th className="table-head-cell">Ciudadano</th>
                    <th className="table-head-cell">Fecha</th>
                    <th className="table-head-cell">Estado</th>
                    <th className="table-head-cell text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredReports.map((report, idx) => (
                    <tr key={report.id} className="table-row">
                      <td className="table-cell text-gray-500 font-mono text-sm">
                        {idx + 1}
                      </td>
                      <td className="table-cell">
                        <div className="font-bold text-gray-800">{getCitizenName(report.citizenId)}</div>
                      </td>
                      <td className="table-cell text-gray-500 text-sm whitespace-nowrap">
                        {new Date(report.createdAt).toLocaleDateString('es-PE', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-2">
                          <span className={`badge ${STATUS_MOD[report.status]}`}>
                            <span className="badge-dot" />
                            {STATUS_LABEL[report.status]}
                          </span>
                          <select
                            value={report.status}
                            onChange={(e) => void handleStatusChange(report.id, e.target.value as ReportStatus)}
                            disabled={updatingId === report.id}
                            className="form-select-sm !w-auto !inline-flex !ml-2"
                          >
                            {STATUS_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>{STATUS_LABEL[opt]}</option>
                            ))}
                          </select>
                        </div>
                      </td>
                      <td className="table-cell-right">
                        <div className="table-actions">
                          <button
                            onClick={() => window.open(report.photoUrl, '_blank')}
                            className="btn-ghost btn-ghost--edit"
                            title="Ver foto"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                              <path fillRule="evenodd" d="M1.5 6a2.25 2.25 0 012.25-2.25h16.5A2.25 2.25 0 0122.5 6v12a2.25 2.25 0 01-2.25 2.25H3.75A2.25 2.25 0 011.5 18V6zM3 16.06V18c0 .414.336.75.75.75h16.5A.75.75 0 0021 18v-1.94l-2.69-2.689a1.5 1.5 0 00-2.12 0l-.88.879.97.97a.75.75 0 11-1.06 1.06l-5.16-5.159a1.5 1.5 0 00-2.12 0L3 16.061zm10.125-7.81a1.125 1.125 0 112.25 0 1.125 1.125 0 01-2.25 0z" clipRule="evenodd" />
                            </svg>
                            Ver foto
                          </button>
                          <button
                            onClick={() => alert(report.description || 'Sin descripción')}
                            className="btn-ghost btn-ghost--edit"
                            title="Ver descripción"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                              <path fillRule="evenodd" d="M4.125 3C3.089 3 2.25 3.84 2.25 4.875V18a3 3 0 003 3h15a3 3 0 01-3-3V4.875C17.25 3.839 16.41 3 15.375 3H4.125zM12 9.75a.75.75 0 000 1.5h1.5a.75.75 0 000-1.5H12zm-.75-2.25a.75.75 0 01.75-.75h1.5a.75.75 0 010 1.5H12a.75.75 0 01-.75-.75zM6 12.75a.75.75 0 000 1.5h7.5a.75.75 0 000-1.5H6zm-.75 3.75a.75.75 0 01.75-.75h7.5a.75.75 0 010 1.5H6a.75.75 0 01-.75-.75zM6 6.75a.75.75 0 00-.75.75v.75c0 .414.336.75.75.75h7.5a.75.75 0 00.75-.75V7.5a.75.75 0 00-.75-.75H6z" clipRule="evenodd" />
                            </svg>
                            Ver descripción
                          </button>
                          <button
                            onClick={() => {
                              setHistoryReportId(report.id);
                              setHistoryCitizenName(getCitizenName(report.citizenId));
                            }}
                            className="btn-ghost btn-ghost--edit"
                            title="Ver historial"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                              <path fillRule="evenodd" d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25zM12.75 6a.75.75 0 00-1.5 0v6c0 .414.336.75.75.75h4.5a.75.75 0 000-1.5h-3.75V6z" clipRule="evenodd" />
                            </svg>
                            Ver historial
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {historyReportId && (
        <StatusHistoryModal
          reportId={historyReportId}
          citizenName={historyCitizenName}
          onClose={() => setHistoryReportId(null)}
        />
      )}
    </div>
  );
}
