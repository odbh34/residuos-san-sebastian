import { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { routeRepository, routeStopRepository } from '../../infrastructure/repositories';
import { getAllRoutes } from '../../application/use-cases/route.use-cases';
import { getRouteStops } from '../../application/use-cases/route-stop.use-cases';
import { RoutesMap } from '../components/RoutesMap';
import type { Route, RouteStatus } from '../../domain/route';
import type { RouteStop } from '../../domain/route-stop';
import axiosClient from '../../infrastructure/http/axiosClient';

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
  const [vehicleTrace, setVehicleTrace] = useState<[number, number][]>([]);
  const [traceRouteName, setTraceRouteName] = useState<string | null>(null);
  const [selected, setSelected] = useState<Route | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const traceRouteId = searchParams.get('traceRouteId');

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

      if (traceRouteId) {
        const route = routeData.find((r) => r.id === traceRouteId);
        if (route) {
          setSelected(route);
          setTraceRouteName(route.name);
          try {
            const res = await axiosClient.get<{ latitude: number; longitude: number }[]>(
              `/vehicle-locations/${traceRouteId}`,
            );
            setVehicleTrace(res.data.map((loc) => [loc.latitude, loc.longitude] as [number, number]));
          } catch {
            setVehicleTrace([]);
          }
        }
      }

      setLoading(false);
    };
    void load();
  }, [traceRouteId]);

  const handleRouteClick = useCallback((route: Route) => {
    if (selected?.id === route.id) {
      setSelected(null);
      setVehicleTrace([]);
      setTraceRouteName(null);
    } else {
      setSelected(route);
      setTraceRouteName(route.name);
      axiosClient.get<{ latitude: number; longitude: number }[]>(
        `/vehicle-locations/${route.id}`,
      ).then((res) => {
        setVehicleTrace(res.data.map((loc) => [loc.latitude, loc.longitude] as [number, number]));
      }).catch(() => setVehicleTrace([]));
    }
  }, [selected]);

  const routesWithStops = routes.filter((r) => (routeStops[r.id]?.length ?? 0) >= 2);

  const traceInfo = useMemo(() => {
    if (!traceRouteId) return null;
    return {
      name: traceRouteName ?? 'Ruta',
      points: vehicleTrace.length,
    };
  }, [traceRouteId, traceRouteName, vehicleTrace.length]);

  return (
    <div className="map-page">
      {/* Header */}
      <div className="map-header">
        <div className="map-back-group">
          <button onClick={() => navigate('/routes')} className="btn-back" aria-label="Volver">←</button>
          <div>
            <h1 className="map-title">Mapa de Rutas Activas</h1>
            <p className="map-location">San Sebastián — Cusco</p>
          </div>
        </div>
        <span className="map-routes-count">
          {loading ? 'Cargando...' : `${routesWithStops.length} ruta(s) en mapa`}
        </span>
        {traceInfo && vehicleTrace.length > 0 && (
          <span className="monitoring-count">
            Trazado: {traceInfo.name} ({traceInfo.points} pts)
          </span>
        )}
      </div>

      <div className="map-body">
        {/* Map */}
        <div className="map-area">
          {loading ? (
            <div className="map-loading">Cargando mapa...</div>
          ) : (
            <RoutesMap routes={routesWithStops} routeStops={routeStops} onRouteClick={handleRouteClick} vehicleTrace={vehicleTrace.length >= 2 ? vehicleTrace : undefined} selectedRouteId={selected?.id} />
          )}
        </div>

        {/* Side panel */}
        <aside className="map-panel">
          <div className="panel-heading">
            <h2>Rutas del día</h2>
          </div>
          <div className="panel-list">
            {routes.length === 0 ? (
              <p className="panel-empty">No hay rutas registradas</p>
            ) : (
              routes.map((route) => {
                const stops = routeStops[route.id] ?? [];
                const isSelected = selected?.id === route.id;
                return (
                  <button
                    key={route.id}
                    onClick={() => handleRouteClick(route)}
                    className={`route-item${isSelected ? ' route-item--selected' : ''}`}
                  >
                    <div className="route-item-inner">
                      <span className={`route-dot ${STATUS_DOT[route.status]}`} />
                      <div className="flex-1 min-w-0">
                        <p className="route-name">{route.name}</p>
                        <p className="route-schedule">{route.scheduledDate} · {route.scheduledTime}</p>
                        <div className="route-meta">
                          <span>{STATUS_LABEL[route.status]}</span>
                          <span className="dot-sep">·</span>
                          <span>{stops.length} parada(s)</span>
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {selected && (
            <div className="panel-selected">
              <p className="selected-name">{selected.name}</p>
              <p className="selected-status">{STATUS_LABEL[selected.status]}</p>
              <button onClick={() => navigate(`/routes/${selected.id}/edit`)} className="selected-edit-btn">
                Editar ruta
              </button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
