import { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { routeRepository, zoneRepository } from '../../infrastructure/repositories';
import { getAllRoutes } from '../../application/use-cases/route.use-cases';
import { getAllZones } from '../../application/use-cases/zone.use-cases';
import type { Report } from '../../domain/report';
import type { Route } from '../../domain/route';
import type { Zone } from '../../domain/zone';
import type { User } from '../../domain/user';
import axiosClient from '../../infrastructure/http/axiosClient';
import { useRouteSocket } from '../../infrastructure/hooks/useRouteSocket';

const fetchRoutes = getAllRoutes(routeRepository);
const fetchZones = getAllZones(zoneRepository);

export function DashboardPage() {
  const [routes, setRoutes] = useState<Route[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [operators, setOperators] = useState<User[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [zonePage, setZonePage] = useState(0);
  const ZONES_PER_PAGE = 5;
  const { user } = useAuth();
  const navigate = useNavigate();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [routeData, zoneData, userRes, reportsRes] = await Promise.all([
        fetchRoutes(),
        fetchZones(),
        axiosClient.get<User[]>('/users'),
        axiosClient.get<Report[]>('/reports'),
      ]);
      setRoutes(routeData);
      setZones(zoneData);
      setOperators(userRes.data.filter((u) => u.role === 'operator'));
      setReports(reportsRes.data);
    } catch (err) {
      console.error('Error al cargar datos del dashboard:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  useRouteSocket(useCallback(({ routeId, status }) => {
    setRoutes((prev) =>
      prev.map((r) => r.id === routeId ? { ...r, status: status as Route['status'] } : r),
    );
  }, []));

  const stats = useMemo(() => {
    const total = routes.length;
    const pending = routes.filter((r) => r.status === 'pending').length;
    const inProgress = routes.filter((r) => r.status === 'in_progress').length;
    const completed = routes.filter((r) => r.status === 'completed').length;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    const reportsTotal = reports.length;
    const reportsPendiente = reports.filter((r) => r.status === 'pendiente').length;
    const reportsEnProceso = reports.filter((r) => r.status === 'en_proceso').length;
    const reportsResuelto = reports.filter((r) => r.status === 'resuelto').length;
    return { total, pending, inProgress, completed, completionRate, operatorsCount: operators.length, zonesCount: zones.length, reportsTotal, reportsPendiente, reportsEnProceso, reportsResuelto };
  }, [routes, operators, zones, reports]);

  const routesPerZone = useMemo(() => {
    return zones.map((zone) => ({ ...zone, count: routes.filter((r) => r.zoneId === zone.id).length }));
  }, [zones, routes]);

  const totalPages = Math.ceil(routesPerZone.length / ZONES_PER_PAGE);
  const currentZones = routesPerZone.slice(zonePage * ZONES_PER_PAGE, (zonePage + 1) * ZONES_PER_PAGE);

  const upcomingRoutes = useMemo(() => {
    return routes
      .filter((r) => r.status !== 'completed')
      .sort((a, b) => {
        if (a.scheduledDate !== b.scheduledDate) return a.scheduledDate.localeCompare(b.scheduledDate);
        return a.scheduledTime.localeCompare(b.scheduledTime);
      })
      .slice(0, 4);
  }, [routes]);

  if (loading) {
    return (
      <div className="dashboard-page items-center justify-center">
        <div className="spinner-container">
          <div className="spinner" />
          <p>Cargando indicadores...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      {/* Header */}
      <div className="dashboard-header">
        <h1>Panel de Control</h1>
        <p>
          Bienvenido, <span className="font-bold text-emerald-800">{user?.name}</span>. Resumen del estado de la recolección de residuos.
        </p>
      </div>

      {/* Content */}
      <div className="dashboard-content">
        {/* KPI Cards */}
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-icon kpi-icon--emerald">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-7 h-7">
                <path d="M11.47 3.84a.75.75 0 011.06 0l8.69 8.69a.75.75 0 101.06-1.06l-8.689-8.69a2.25 2.25 0 00-3.182 0l-8.69 8.69a.75.75 0 001.061 1.06l8.69-8.69z" />
                <path d="M12 5.432l8.159 8.159c.03.03.06.058.091.086v6.198c0 1.035-.84 1.875-1.875 1.875H15a.75.75 0 01-.75-.75v-4.5a.75.75 0 00-.75-.75h-3a.75.75 0 00-.75.75V21a.75.75 0 01-.75.75H5.625a1.875 1.875 0 01-1.875-1.875v-6.198a2.29 2.29 0 00.091-.086L12 5.43z" />
              </svg>
            </div>
            <div>
              <p className="kpi-label">Rutas Totales</p>
              <h3 className="kpi-value">{stats.total}</h3>
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-icon kpi-icon--sky">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-7 h-7">
                <path d="M3.375 3C2.339 3 1.5 3.84 1.5 4.875v.75c0 1.036.84 1.875 1.875 1.875h17.25c1.035 0 1.875-.84 1.875-1.875v-.75C22.5 3.839 21.66 3 20.625 3H3.375z" />
                <path fillRule="evenodd" d="M3.085 9A1.5 1.5 0 001.5 10.5v7.875c0 1.036.84 1.875 1.875 1.875H6.75A2.25 2.25 0 009 18v-.75h6V18a2.25 2.25 0 002.25 2.25h3.375A1.875 1.875 0 0022.5 18.375V10.5A1.5 1.5 0 0020.915 9H3.085zM9 12.75A.75.75 0 019.75 12h4.5a.75.75 0 010 1.5h-4.5a.75.75 0 01-.75-.75z" clipRule="evenodd" />
              </svg>
            </div>
            <div>
              <p className="kpi-label">En Progreso</p>
              <h3 className="kpi-value">{stats.inProgress}</h3>
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-icon kpi-icon--amber">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-7 h-7">
                <path d="M4.5 6.375a4.125 4.125 0 118.25 0 4.125 4.125 0 01-8.25 0zM14.25 8.625a3.375 3.375 0 116.75 0 3.375 3.375 0 01-6.75 0zM1.5 19.125a7.125 7.125 0 0114.25 0v.003l-.001.119a.75.75 0 01-.363.63 13.067 13.067 0 01-6.761 1.873c-2.472 0-4.786-.684-6.76-1.873a.75.75 0 01-.364-.63l-.001-.122zM17.25 19.128l-.001.144a2.25 2.25 0 01-.896 1.795 14.59 14.59 0 01-3.233 1.637 8.62 8.62 0 005.13-5.704 6.375 6.375 0 00-6.23-5.228H15a6.75 6.75 0 016.75 6.75v.004-.002.138z" />
              </svg>
            </div>
            <div>
              <p className="kpi-label">Operadores</p>
              <h3 className="kpi-value">{stats.operatorsCount}</h3>
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-icon kpi-icon--indigo">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-7 h-7">
                <path fillRule="evenodd" d="M11.54 22.351l.07.04.028.016a.76.76 0 00.723 0l.028-.015.071-.041a16.975 16.975 0 001.144-.742 19.58 19.58 0 002.683-2.282c1.944-1.99 3.963-4.98 3.963-8.827a8.25 8.25 0 00-16.5 0c0 3.846 2.02 6.837 3.963 8.827a19.58 19.58 0 002.682 2.282 16.975 16.975 0 001.145.742zM12 13.5a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
              </svg>
            </div>
            <div>
              <p className="kpi-label">Zonas Activas</p>
              <h3 className="kpi-value">{stats.zonesCount}</h3>
            </div>
          </div>

        </div>

        {/* Analytics */}
        <div className="analytics-grid">
          {/* Progress Card */}
          <div className="progress-card">
            <div>
              <h3 className="progress-title">Avance General del Día</h3>
              <p className="progress-subtitle">Porcentaje de rutas completadas respecto al total programado.</p>

              <div className="relative pt-1">
                <div className="flex mb-3.5 items-center justify-between">
                  <span className="progress-rate-label">Tasa de Completado</span>
                  <span className="progress-rate-value">{stats.completionRate}%</span>
                </div>
                <div className="progress-bar-wrapper">
                  <div className="progress-bar-fill" style={{ width: `${stats.completionRate}%` }} />
                </div>
              </div>
            </div>

            <div className="progress-breakdown">
              <div className="breakdown-item">
                <p className="breakdown-label">Pendientes</p>
                <div className="breakdown-count">
                  <span className="breakdown-dot bg-amber-400" />
                  <span className="breakdown-number">{stats.pending}</span>
                </div>
              </div>
              <div className="breakdown-item">
                <p className="breakdown-label">En Progreso</p>
                <div className="breakdown-count">
                  <span className="breakdown-dot bg-sky-400" />
                  <span className="breakdown-number">{stats.inProgress}</span>
                </div>
              </div>
              <div className="breakdown-item">
                <p className="breakdown-label">Completadas</p>
                <div className="breakdown-count">
                  <span className="breakdown-dot bg-emerald-400" />
                  <span className="breakdown-number">{stats.completed}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="quick-actions-card">
            <div>
              <h3 className="quick-actions-title">Acciones Rápidas</h3>
              <div className="quick-actions-list">
                <button onClick={() => navigate('/routes/new')} className="action-quick-btn">
                  <span className="flex items-center gap-3">
                    <span className="action-icon bg-emerald-50 text-emerald-700">＋</span>
                    Crear nueva ruta
                  </span>
                  <span className="action-arrow">→</span>
                </button>
                <button onClick={() => navigate('/map')} className="action-quick-btn">
                  <span className="flex items-center gap-3">
                    <span className="action-icon bg-sky-50 text-sky-700">🗺️</span>
                    Ver mapa de recolección
                  </span>
                  <span className="action-arrow">→</span>
                </button>
                <button onClick={() => navigate('/users')} className="action-quick-btn">
                  <span className="flex items-center gap-3">
                    <span className="action-icon bg-amber-50 text-amber-700">👤</span>
                    Gestionar operarios
                  </span>
                  <span className="action-arrow">→</span>
                </button>
              </div>
            </div>
            <div className="note-box">
              📌 <strong>Nota:</strong> Los datos se sincronizan automáticamente con la central de operaciones de la Municipalidad de San Sebastián.
            </div>
          </div>
        </div>

        {/* Detailed Breakdown */}
        <div className="analytics-grid">
          {/* Upcoming Routes */}
          <div className="upcoming-card">
            <div className="upcoming-header">
              <h3 className="upcoming-title">Próximas Rutas Activas</h3>
              <button onClick={() => navigate('/routes')} className="btn-link">Ver todas</button>
            </div>

            {upcomingRoutes.length === 0 ? (
              <div className="text-center py-16 border border-dashed border-gray-200 rounded-2xl">
                <span className="text-3xl">🎉</span>
                <p className="text-sm text-gray-600 font-bold mt-3">No hay rutas activas programadas</p>
                <p className="text-xs text-gray-500 mt-1">Todas las rutas están completadas o sin programar.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {upcomingRoutes.map((route) => (
                  <div key={route.id} className="upcoming-item">
                    <div>
                      <p className="route-name">{route.name}</p>
                      <p className="route-schedule">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                        </svg>
                        Programado: {route.scheduledDate} a las {route.scheduledTime}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className={`badge badge--${route.status === 'pending' ? 'pending' : 'progress'}`}>
                        {route.status === 'pending' ? 'Pendiente' : 'En progreso'}
                      </span>
                      <button
                        onClick={() => navigate(`/routes/${route.id}/edit`)}
                        className="btn-ghost btn-ghost--edit text-xs"
                      >
                        Monitorear
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Reports */}
          <div className="zones-card">
            <h3 className="zones-title">Reportes Ciudadanos</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between py-2 border-b border-gray-50">
                <span className="flex items-center gap-2 text-sm font-semibold text-gray-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" />
                  Pendientes
                </span>
                <span className="bg-amber-50 text-amber-700 font-bold text-sm px-3 py-1 rounded-lg">
                  {stats.reportsPendiente}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-gray-50">
                <span className="flex items-center gap-2 text-sm font-semibold text-gray-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-400 inline-block" />
                  En Proceso
                </span>
                <span className="bg-blue-50 text-blue-700 font-bold text-sm px-3 py-1 rounded-lg">
                  {stats.reportsEnProceso}
                </span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="flex items-center gap-2 text-sm font-semibold text-gray-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" />
                  Resueltos
                </span>
                <span className="bg-emerald-50 text-emerald-700 font-bold text-sm px-3 py-1 rounded-lg">
                  {stats.reportsResuelto}
                </span>
              </div>
            </div>
          </div>

          {/* Zones */}
          <div className="zones-card">
            <h3 className="zones-title">Cobertura por Zonas</h3>
            <div>
              {currentZones.map((zone) => (
                <div key={zone.id} className="zone-row">
                  <span className="zone-name">{zone.name}</span>
                  <span className="zone-count">{zone.count} {zone.count === 1 ? 'ruta' : 'rutas'}</span>
                </div>
              ))}
              {routesPerZone.length > ZONES_PER_PAGE && (
                <div className="zone-pagination">
                  <button
                    onClick={() => setZonePage((p) => Math.max(0, p - 1))}
                    disabled={zonePage === 0}
                    className="zone-page-btn"
                  >←</button>
                  <span className="zone-page-indicator">{zonePage + 1}/{totalPages}</span>
                  <button
                    onClick={() => setZonePage((p) => Math.min(totalPages - 1, p + 1))}
                    disabled={zonePage >= totalPages - 1}
                    className="zone-page-btn"
                  >→</button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
