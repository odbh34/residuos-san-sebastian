import { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { routeRepository, zoneRepository } from '../../infrastructure/repositories';
import { getAllRoutes, deleteRoute } from '../../application/use-cases/route.use-cases';
import { getAllZones } from '../../application/use-cases/zone.use-cases';
import type { Route, RouteStatus } from '../../domain/route';
import type { Zone } from '../../domain/zone';
import type { User } from '../../domain/user';
import axiosClient from '../../infrastructure/http/axiosClient';
import { useRouteSocket } from '../../infrastructure/hooks/useRouteSocket';

const STATUS_LABEL: Record<RouteStatus, string> = {
  pending: 'Pendiente',
  in_progress: 'En progreso',
  completed: 'Completada',
};

const STATUS_MOD: Record<RouteStatus, string> = {
  pending: 'badge--pending',
  in_progress: 'badge--progress',
  completed: 'badge--done',
};

const fetchRoutes = getAllRoutes(routeRepository);
const fetchZones = getAllZones(zoneRepository);
const removeRoute = deleteRoute(routeRepository);

export function RoutesPage() {
  const [routes, setRoutes] = useState<Route[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [operators, setOperators] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [zoneFilter, setZoneFilter] = useState<string>('all');

  const navigate = useNavigate();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [routeData, zoneData, userRes] = await Promise.all([
        fetchRoutes(),
        fetchZones(),
        axiosClient.get<User[]>('/users'),
      ]);
      setRoutes(routeData);
      setZones(zoneData);
      setOperators(userRes.data.filter((u) => u.role === 'operator'));
    } catch (err) {
      console.error('Error al cargar datos de rutas:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const getZoneName = (zoneId: string | null) =>
    zoneId ? (zones.find((z) => z.id === zoneId)?.name ?? 'Zona desconocida') : 'Sin zona';

  const getOperatorName = (operatorId: string | null) =>
    operatorId ? (operators.find((op) => op.id === operatorId)?.name ?? 'Desconocido') : 'Sin asignar';

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`¿Eliminar la ruta "${name}"? Esta acción no se puede deshacer.`)) return;
    try {
      await removeRoute(id);
      setRoutes((prev) => prev.filter((r) => r.id !== id));
    } catch {
      alert('Error al eliminar la ruta. Inténtalo de nuevo.');
    }
  };

  useRouteSocket(useCallback(({ routeId, status }) => {
    setRoutes((prev) => {
      // Solo actualizar si es un estado válido de ruta
      if (status !== 'pending' && status !== 'in_progress' && status !== 'completed') return prev;
      return prev.map((r) => r.id === routeId ? { ...r, status: status as RouteStatus } : r);
    });
  }, []));

  const filteredRoutes = useMemo(() => {
    return routes.filter((route) => {
      const matchesSearch = route.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (route.description && route.description.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesStatus = statusFilter === 'all' || route.status === statusFilter;
      const matchesZone = zoneFilter === 'all' || route.zoneId === zoneFilter;
      return matchesSearch && matchesStatus && matchesZone;
    });
  }, [routes, searchTerm, statusFilter, zoneFilter]);

  return (
    <div className="routes-page">
      {/* Header */}
      <div className="routes-header">
        <div>
          <h1>Rutas de Recolección</h1>
          <p>Crea, edita y gestiona las rutas de residuos sólidos del distrito.</p>
        </div>
        <div className="routes-header-actions">
          <button onClick={() => navigate('/map')} className="btn-secondary">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 text-gray-500">
              <path d="m10.024 16.945.011.008c.616.486 1.455.518 2.052.053l.006-.005 5.568-4.331-7.637-6.01-5.568 4.331a1.272 1.272 0 0 0-.001 2.022l5.569 3.932zm-2.091 1.626 5.569 3.931c.617.487 1.455.519 2.052.054a1.266 1.266 0 0 0 .007-.005l5.568-4.331-7.637-6.01-5.559 4.361zm1.003-8.835 7.637 6.01 5.569-4.33a1.27 1.27 0 0 0-.001-2.023L16.573 5.46a1.276 1.276 0 0 0-2.058-.049l-5.584 4.325z" />
            </svg>
            Ver mapa de rutas
          </button>
          <button onClick={() => navigate('/routes/new')} className="btn-primary">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
              <path fillRule="evenodd" d="M12 3.75a.75.75 0 01.75.75v6.75h6.75a.75.75 0 010 1.5h-6.75v6.75a.75.75 0 01-1.5 0v-6.75H4.5a.75.75 0 010-1.5h6.75V4.5a.75.75 0 01.75-.75z" clipRule="evenodd" />
            </svg>
            Nueva ruta
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="routes-content">
        {/* Filters */}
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
                placeholder="Buscar por nombre de ruta..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="form-input"
              />
            </div>
            <div className="filter-select-wrap">
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="form-select">
                <option value="all">Todos los estados</option>
                <option value="pending">Pendientes</option>
                <option value="in_progress">En progreso</option>
                <option value="completed">Completadas</option>
              </select>
            </div>
            <div className="filter-select-wrap">
              <select value={zoneFilter} onChange={(e) => setZoneFilter(e.target.value)} className="form-select">
                <option value="all">Todas las zonas</option>
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>{z.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="filters-count">Mostrando {filteredRoutes.length} de {routes.length} rutas</div>
        </div>

        {/* Table */}
        {loading ? (
          <div className="card">
            <div className="spinner-container">
              <div className="spinner" />
              <p>Cargando rutas...</p>
            </div>
          </div>
        ) : filteredRoutes.length === 0 ? (
          <div className="card mx-auto mt-6 max-w-xl">
            <div className="empty-state">
              <div className="empty-icon">🗺️</div>
              <h3>No se encontraron rutas</h3>
              <p>Intenta cambiar los términos de búsqueda o los filtros aplicados.</p>
              <button onClick={() => navigate('/routes/new')} className="btn-primary mt-6 inline-flex">
                + Registrar Nueva Ruta
              </button>
            </div>
          </div>
        ) : (
          <div className="data-table-wrapper">
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="table-head-cell">Nombre de la Ruta</th>
                    <th className="table-head-cell">Programación</th>
                    <th className="table-head-cell">Zona</th>
                    <th className="table-head-cell">Estado</th>
                    <th className="table-head-cell">Operador Asignado</th>
                    <th className="table-head-cell text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRoutes.map((route) => (
                    <tr key={route.id} className="table-row">
                      <td className="table-cell">
                        <div className="font-bold text-gray-800 text-base">{route.name}</div>
                        {route.description && (
                          <div className="text-xs text-gray-500 font-medium mt-1 max-w-xs truncate" title={route.description}>
                            {route.description}
                          </div>
                        )}
                      </td>
                      <td className="table-cell text-gray-600 font-medium">
                        <div className="flex items-center gap-2 text-sm">
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 text-gray-400">
                            <path fillRule="evenodd" d="M6.75 2.25A.75.75 0 017.5 3v1.5h9V3A.75.75 0 0118 3v1.5h.75a3 3 0 013 3v11.25a3 3 0 01-3 3H5.25a3 3 0 01-3-3V7.5a3 3 0 013-3H6V3a.75.75 0 01.75-.75zm13.5 9H3.75v7.25c0 .828.672 1.5 1.5 1.5h13.5c.828 0 1.5-.672 1.5-1.5V11.25z" clipRule="evenodd" />
                          </svg>
                          <span className="font-semibold">{route.scheduledDate}</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-gray-500 mt-1.5">
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5 text-gray-400">
                            <path fillRule="evenodd" d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25zM12.75 6a.75.75 0 00-1.5 0v6c0 .414.336.75.75.75h4.5a.75.75 0 000-1.5h-3.75V6z" clipRule="evenodd" />
                          </svg>
                          <span>{route.scheduledTime}</span>
                        </div>
                      </td>
                      <td className="table-cell">
                        <span className="zone-pill">{getZoneName(route.zoneId)}</span>
                      </td>
                      <td className="table-cell">
                        <span className={`badge ${STATUS_MOD[route.status]}`}>
                          <span className="badge-dot" />
                          {STATUS_LABEL[route.status]}
                        </span>
                      </td>
                      <td className="table-cell">
                        <div className="font-bold text-gray-700">{getOperatorName(route.operatorId)}</div>
                      </td>
                      <td className="table-cell-right">
                        <div className="table-actions">
                          <button
                            onClick={() => navigate(`/routes/${route.id}/edit`)}
                            className="btn-ghost btn-ghost--edit"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                              <path d="M21.731 2.269a2.625 2.625 0 00-3.712 0l-1.157 1.157 3.712 3.712 1.157-1.157a2.625 2.625 0 000-3.712zM19.513 8.199l-3.712-3.712-12.15 12.15a5.25 5.25 0 00-1.32 2.214l-.8 2.685a.75.75 0 00.933.933l2.685-.8a5.25 5.25 0 002.214-1.32L19.513 8.2z" />
                            </svg>
                            Editar
                          </button>
                          {route.status === 'completed' && (
                            <button
                              onClick={() => navigate(`/map?traceRouteId=${route.id}`)}
                              className="btn-ghost"
                              title="Ver trazado del recorrido"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                                <path d="M10.788 3.21c.448-1.077 1.976-1.077 2.424 0l2.082 5.006 5.404.434c1.164.093 1.636 1.545.749 2.305l-4.117 3.527 1.257 5.273c.271 1.136-.964 2.033-1.96 1.425L12 18.354 7.373 21.18c-.996.608-2.231-.29-1.96-1.425l1.257-5.273-4.117-3.527c-.887-.76-.415-2.212.749-2.305l5.404-.434 2.082-5.005Z" />
                              </svg>
                              Trazado
                            </button>
                          )}
                          <button
                            onClick={() => void handleDelete(route.id, route.name)}
                            className="btn-ghost btn-ghost--delete"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                              <path fillRule="evenodd" d="M16.5 4.478v.227a48.816 48.816 0 013.878.512.75.75 0 11-.256 1.478l-.209-.035-1.005 13.07a3 3 0 01-2.991 2.77H8.084a3 3 0 01-2.991-2.77L4.087 6.66l-.209.035a.75.75 0 01-.256-1.478A48.567 48.567 0 017.5 4.705v-.227c0-1.564 1.213-2.9 2.816-2.951a52.662 52.662 0 013.369 0c1.603.051 2.815 1.387 2.815 2.951zm-6.136-1.452a51.196 51.196 0 013.273 0C14.39 3.02 15 3.668 15 4.478v.113a49.488 49.488 0 00-6 0v-.113c0-.81.609-1.46 1.364-1.52zM9 10.5a.75.75 0 01.75.75v6.75a.75.75 0 01-1.5 0v-6.75a.75.75 0 01.75-.75zm5.25.75a.75.75 0 00-1.5 0v6.75a.75.75 0 001.5 0v-6.75z" clipRule="evenodd" />
                            </svg>
                            Eliminar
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
    </div>
  );
}
