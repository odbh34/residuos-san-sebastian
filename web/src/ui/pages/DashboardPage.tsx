import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { routeRepository, zoneRepository } from '../../infrastructure/repositories';
import { getAllRoutes, deleteRoute } from '../../application/use-cases/route.use-cases';
import { getAllZones } from '../../application/use-cases/zone.use-cases';
import type { Route, RouteStatus } from '../../domain/route';
import type { Zone } from '../../domain/zone';
import type { User } from '../../domain/user';
import axiosClient from '../../infrastructure/http/axiosClient';

const STATUS_LABEL: Record<RouteStatus, string> = {
  pending: 'Pendiente',
  in_progress: 'En progreso',
  completed: 'Completada',
};

const STATUS_CLASS: Record<RouteStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  in_progress: 'bg-blue-100 text-blue-800',
  completed: 'bg-green-100 text-green-800',
};

const fetchRoutes = getAllRoutes(routeRepository);
const fetchZones = getAllZones(zoneRepository);
const removeRoute = deleteRoute(routeRepository);

export function DashboardPage() {
  const [routes, setRoutes] = useState<Route[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [operators, setOperators] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const load = useCallback(async () => {
    setLoading(true);
    const [routeData, zoneData, userRes] = await Promise.all([
      fetchRoutes(),
      fetchZones(),
      axiosClient.get<User[]>('/users'),
    ]);
    setRoutes(routeData);
    setZones(zoneData);
    setOperators(userRes.data.filter((u) => u.role === 'operator'));
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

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

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-green-800 text-white px-6 py-4 shadow-md">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold leading-tight">Sistema de Residuos Sólidos</h1>
            <p className="text-green-300 text-xs">Municipalidad Distrital de San Sebastián</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-green-200 text-sm hidden sm:block">{user?.name}</span>
            <button
              onClick={() => navigate('/map')}
              className="border border-green-400 hover:bg-green-700 text-white text-sm px-3 py-1.5 rounded-lg transition-colors"
            >
              Ver mapa
            </button>
            <button
              onClick={() => { logout(); navigate('/login'); }}
              className="border border-green-400 hover:bg-green-700 text-white text-sm px-3 py-1.5 rounded-lg transition-colors"
            >
              Cerrar sesión
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-800">Rutas de recolección</h2>
          <button
            onClick={() => navigate('/routes/new')}
            className="bg-green-700 hover:bg-green-800 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors"
          >
            + Nueva ruta
          </button>
        </div>

        {loading ? (
          <div className="text-center py-16 text-gray-400">Cargando rutas...</div>
        ) : routes.length === 0 ? (
          <div className="bg-white rounded-xl shadow p-12 text-center text-gray-400">
            <p className="text-lg font-medium">No hay rutas registradas</p>
            <p className="text-sm mt-1">Crea la primera ruta con el botón de arriba.</p>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    {['Nombre', 'Fecha', 'Hora', 'Zona', 'Estado', 'Operador', 'Acciones'].map((h) => (
                      <th key={h} className={`px-4 py-3 font-semibold text-gray-600 ${h === 'Acciones' ? 'text-right' : 'text-left'}`}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {routes.map((route) => (
                    <tr key={route.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-800">{route.name}</p>
                        {route.description && (
                          <p className="text-xs text-gray-400 mt-0.5 truncate max-w-xs">
                            {route.description}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{route.scheduledDate}</td>
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{route.scheduledTime}</td>
                      <td className="px-4 py-3 text-gray-600 text-sm">{getZoneName(route.zoneId)}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium whitespace-nowrap ${STATUS_CLASS[route.status]}`}>
                          {STATUS_LABEL[route.status]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-600 text-sm">{getOperatorName(route.operatorId)}</td>
                      <td className="px-4 py-3">
                        <div className="flex gap-3 justify-end">
                          <button
                            onClick={() => navigate(`/routes/${route.id}/edit`)}
                            className="text-blue-600 hover:text-blue-800 font-medium text-sm"
                          >
                            Editar
                          </button>
                          <button
                            onClick={() => void handleDelete(route.id, route.name)}
                            className="text-red-500 hover:text-red-700 font-medium text-sm"
                          >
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
      </main>
    </div>
  );
}
