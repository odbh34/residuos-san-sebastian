import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { routeRepository, routeStopRepository } from '../../infrastructure/repositories';
import { getAllRoutes } from '../../application/use-cases/route.use-cases';
import { getRouteStops } from '../../application/use-cases/route-stop.use-cases';
import { RoutesMap } from '../components/RoutesMap';
import type { Route, RouteStatus } from '../../domain/route';
import type { RouteStop } from '../../domain/route-stop';

const STATUS_LABEL: Record<RouteStatus, string> = {
  pending: 'Pendiente',
  in_progress: 'En progreso',
  completed: 'Completada',
};

const STATUS_DOT: Record<RouteStatus, string> = {
  pending: 'bg-yellow-400',
  in_progress: 'bg-blue-500',
  completed: 'bg-green-500',
};

const fetchRoutes = getAllRoutes(routeRepository);
const fetchStops = getRouteStops(routeStopRepository);

export function MapPage() {
  const [routes, setRoutes] = useState<Route[]>([]);
  const [routeStops, setRouteStops] = useState<Record<string, RouteStop[]>>({});
  const [selected, setSelected] = useState<Route | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const load = async () => {
      const routeData = await fetchRoutes();
      setRoutes(routeData);

      const stopsEntries = await Promise.all(
        routeData.map(async (r) => {
          try {
            const stops = await fetchStops(r.id);
            return [r.id, stops] as const;
          } catch {
            return [r.id, []] as const;
          }
        }),
      );

      setRouteStops(Object.fromEntries(stopsEntries));
      setLoading(false);
    };
    void load();
  }, []);

  const handleRouteClick = useCallback((route: Route) => {
    setSelected((prev) => (prev?.id === route.id ? null : route));
  }, []);

  const routesWithStops = routes.filter((r) => (routeStops[r.id]?.length ?? 0) >= 2);

  return (
    <div className="h-screen flex flex-col">
      <header className="bg-green-800 text-white px-6 py-3 shadow-md flex-shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/dashboard')}
            className="text-green-300 hover:text-white text-xl px-1"
            aria-label="Volver"
          >
            ←
          </button>
          <div>
            <h1 className="text-base font-bold">Mapa de rutas activas</h1>
            <p className="text-green-300 text-xs">San Sebastián — Cusco</p>
          </div>
          <span className="ml-auto text-green-300 text-xs">
            {loading ? 'Cargando...' : `${routesWithStops.length} ruta(s) en mapa`}
          </span>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Map area */}
        <div className="flex-1 relative">
          {loading ? (
            <div className="h-full flex items-center justify-center text-gray-400">
              Cargando mapa...
            </div>
          ) : (
            <RoutesMap
              routes={routesWithStops}
              routeStops={routeStops}
              onRouteClick={handleRouteClick}
            />
          )}
        </div>

        {/* Side panel */}
        <aside className="w-72 bg-white border-l border-gray-200 flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100">
            <h2 className="text-sm font-semibold text-gray-700">Rutas del día</h2>
          </div>
          <div className="flex-1 overflow-y-auto">
            {routes.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-8">No hay rutas registradas</p>
            ) : (
              routes.map((route) => {
                const stops = routeStops[route.id] ?? [];
                const isSelected = selected?.id === route.id;
                return (
                  <button
                    key={route.id}
                    onClick={() => handleRouteClick(route)}
                    className={`w-full text-left px-4 py-3 border-b border-gray-50 transition-colors ${
                      isSelected ? 'bg-green-50' : 'hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <span className={`mt-1.5 w-2 h-2 rounded-full flex-shrink-0 ${STATUS_DOT[route.status]}`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-800 truncate">{route.name}</p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {route.scheduledDate} · {route.scheduledTime}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-gray-400">{STATUS_LABEL[route.status]}</span>
                          <span className="text-xs text-gray-300">·</span>
                          <span className="text-xs text-gray-400">{stops.length} parada(s)</span>
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {selected && (
            <div className="p-4 border-t border-gray-100 bg-green-50">
              <p className="text-xs font-semibold text-green-800 truncate">{selected.name}</p>
              <p className="text-xs text-green-700 mt-0.5">{STATUS_LABEL[selected.status]}</p>
              <button
                onClick={() => navigate(`/routes/${selected.id}/edit`)}
                className="mt-2 w-full text-xs bg-green-700 hover:bg-green-800 text-white py-1.5 rounded transition-colors"
              >
                Editar ruta
              </button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
