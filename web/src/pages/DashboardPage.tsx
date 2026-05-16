import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../contexts/AuthContext';
import type { Route, RouteStatus, ApiUser } from '../types';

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

export function DashboardPage() {
  const [routes, setRoutes] = useState<Route[]>([]);
  const [operators, setOperators] = useState<ApiUser[]>([]);
  const [loading, setLoading] = useState(true);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([api.get<Route[]>('/routes'), api.get<ApiUser[]>('/users')])
      .then(([rRes, uRes]) => {
        setRoutes(rRes.data);
        setOperators(uRes.data.filter((u) => u.role === 'operator'));
      })
      .finally(() => setLoading(false));
  }, []);

  const getOperatorName = (id: string | null) => {
    if (!id) return 'Sin asignar';
    return operators.find((op) => op.id === id)?.name ?? 'Desconocido';
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`¿Eliminar la ruta "${name}"? Esta acción no se puede deshacer.`))
      return;
    try {
      await api.delete(`/routes/${id}`);
      setRoutes((prev) => prev.filter((r) => r.id !== id));
    } catch {
      alert('Error al eliminar la ruta. Inténtalo de nuevo.');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-green-800 text-white px-6 py-4 shadow-md">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold leading-tight">
              Sistema de Residuos Sólidos
            </h1>
            <p className="text-green-300 text-xs">
              Municipalidad Distrital de San Sebastián
            </p>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-green-200 text-sm hidden sm:block">
              {user?.name}
            </span>
            <button
              onClick={handleLogout}
              className="border border-green-400 hover:bg-green-700 text-white text-sm px-3 py-1.5 rounded-lg transition-colors"
            >
              Cerrar sesión
            </button>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-800">
            Rutas de recolección
          </h2>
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
                    <th className="text-left px-4 py-3 font-semibold text-gray-600">
                      Nombre
                    </th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-600">
                      Fecha
                    </th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-600">
                      Hora
                    </th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-600">
                      Zonas
                    </th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-600">
                      Estado
                    </th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-600">
                      Operador
                    </th>
                    <th className="text-right px-4 py-3 font-semibold text-gray-600">
                      Acciones
                    </th>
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
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                        {route.scheduledDate}
                      </td>
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                        {route.scheduledTime}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1 max-w-[160px]">
                          {route.zones.map((z) => (
                            <span
                              key={z}
                              className="bg-gray-100 text-gray-700 text-xs px-1.5 py-0.5 rounded font-mono"
                            >
                              {z}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium whitespace-nowrap ${STATUS_CLASS[route.status]}`}
                        >
                          {STATUS_LABEL[route.status]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-600 text-sm">
                        {getOperatorName(route.operatorId)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-3 justify-end">
                          <button
                            onClick={() => navigate(`/routes/${route.id}/edit`)}
                            className="text-blue-600 hover:text-blue-800 font-medium text-sm"
                          >
                            Editar
                          </button>
                          <button
                            onClick={() => handleDelete(route.id, route.name)}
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
