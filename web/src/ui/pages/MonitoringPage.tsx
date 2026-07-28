import { useEffect, useState, useCallback, useMemo, useRef, Fragment } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import type { Route } from '../../domain/route';
import type { RouteStop } from '../../domain/route-stop';
import type { User } from '../../domain/user';
import type { VehicleLocationPayload, AlertPayload } from '../../domain/vehicle-location';
import { routeStopRepository } from '../../infrastructure/repositories';
import { getRouteStops } from '../../application/use-cases/route-stop.use-cases';
import axiosClient from '../../infrastructure/http/axiosClient';
import { useMonitoringSocket } from '../../infrastructure/hooks/useMonitoringSocket';
import { CENTER, TILE_URL, ATTRIBUTION } from '../map-constants';

const fetchStops = getRouteStops(routeStopRepository);

const ROUTE_COLORS = [
  '#ef4444', '#3b82f6', '#22c55e', '#f59e0b',
  '#8b5cf6', '#ec4899', '#14b8a6', '#f97316',
  '#6366f1', '#84cc16', '#06b6d4', '#d946ef',
];

const stopIcon = (order: number, color: string) =>
  L.divIcon({
    html: `<div style="width:22px;height:22px;border-radius:50%;background:${color};color:#fff;
      display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;
      border:2px solid #fff;box-shadow:0 2px 4px rgba(0,0,0,.25)">${order}</div>`,
    className: '',
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });

const STALE_THRESHOLD_MS = 60_000;
const STALE_CHECK_INTERVAL_MS = 30_000;

function vehicleIcon(isStale: boolean) {
  const bg = isStale ? '#9ca3af' : '#059669';
  const pulse = isStale ? '' : 'animation:pulse 2s infinite;';
  return L.divIcon({
    html: `<div style="width:36px;height:36px;border-radius:50%;background:${bg};color:#fff;
      display:flex;align-items:center;justify-content:center;font-size:18px;
      border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.3);${pulse}">🚛</div>`,
    className: '',
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });
}

const fmtCoord = (n: number) => n.toFixed(4);

const fmtTime = (iso: string) => {
  const d = new Date(iso);
  const diff = Date.now() - d.getTime();
  if (diff < 60_000) return 'Ahora';
  const min = Math.floor(diff / 60_000);
  if (min < 60) return `Hace ${min} min`;
  return d.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
};

const fmtTimeFull = (iso: string) =>
  new Date(iso).toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

interface RecenterProps {
  lat: number;
  lng: number;
}

function RecenterMap({ lat, lng }: RecenterProps) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], 14, { animate: true });
  }, [map, lat, lng]);
  return null;
}

export function MonitoringPage() {
  const [activeRoutes, setActiveRoutes] = useState<Route[]>([]);
  const [routeStops, setRouteStops] = useState<Record<string, RouteStop[]>>({});
  const [operators, setOperators] = useState<Record<string, string>>({});
  const [locations, setLocations] = useState<Record<string, VehicleLocationPayload>>({});
  const [staleMap, setStaleMap] = useState<Record<string, boolean>>({});
  const [alerts, setAlerts] = useState<AlertPayload[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const staleTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [routesRes, usersRes] = await Promise.all([
        axiosClient.get<Route[]>('/routes'),
        axiosClient.get<User[]>('/users'),
      ]);

      const active = routesRes.data.filter((r) => r.status === 'in_progress');
      setActiveRoutes(active);

      const opMap: Record<string, string> = {};
      for (const u of usersRes.data) {
        if (u.role === 'operator') opMap[u.id] = u.name;
      }
      setOperators(opMap);

      const locRes = await Promise.all(
        active.map((r) =>
          axiosClient
            .get<VehicleLocationPayload>(`/vehicle-locations/${r.id}/latest`)
            .then((res) => ({ routeId: r.id, data: res.data }))
            .catch(() => ({ routeId: r.id, data: null })),
        ),
      );
      const locMap: Record<string, VehicleLocationPayload> = {};
      for (const item of locRes) {
        if (item.data) locMap[item.routeId] = item.data;
      }
      setLocations(locMap);

      const stopsEntries = await Promise.all(
        active.map(async (r) => {
          try {
            const stops = await fetchStops(r.id);
            return [r.id, stops] as const;
          } catch {
            return [r.id, []] as const;
          }
        }),
      );
      setRouteStops(Object.fromEntries(stopsEntries));
    } catch (err) {
      console.error('Error al cargar datos de monitoreo:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    staleTimerRef.current = setInterval(() => {
      const now = Date.now();
      setStaleMap((prev) => {
        const next = { ...prev };
        for (const [routeId, loc] of Object.entries(locations)) {
          const age = now - new Date(loc.createdAt).getTime();
          next[routeId] = age > STALE_THRESHOLD_MS;
        }
        return next;
      });
    }, STALE_CHECK_INTERVAL_MS);
    return () => {
      if (staleTimerRef.current) clearInterval(staleTimerRef.current);
    };
  }, [locations]);

  const handleLocationUpdate = useCallback((payload: VehicleLocationPayload) => {
    setLocations((prev) => ({ ...prev, [payload.routeId]: payload }));
    setStaleMap((prev) => ({ ...prev, [payload.routeId]: false }));
  }, []);

  const handleAlert = useCallback((payload: AlertPayload) => {
    setAlerts((prev) => [payload, ...prev].slice(0, 50));
  }, []);

  const handleRouteStatusChanged = useCallback(async (payload: { routeId: string; status: string }) => {
    if (payload.status === 'in_progress') {
      try {
        const [routesRes] = await Promise.all([
          axiosClient.get<Route[]>('/routes'),
        ]);
        const route = routesRes.data.find((r) => r.id === payload.routeId);
        if (!route) return;

        setActiveRoutes((prev) => {
          if (prev.some((r) => r.id === route.id)) return prev;
          return [...prev, route];
        });

        const [stopsRes, locRes] = await Promise.all([
          fetchStops(route.id).catch(() => [] as RouteStop[]),
          axiosClient
            .get<VehicleLocationPayload>(`/vehicle-locations/${route.id}/latest`)
            .then((r) => r.data)
            .catch(() => null),
        ]);

        setRouteStops((prev) => ({ ...prev, [route.id]: stopsRes }));
        if (locRes) {
          setLocations((prev) => ({ ...prev, [route.id]: locRes }));
        }
      } catch {}
    } else if (payload.status === 'completed') {
      setActiveRoutes((prev) => prev.filter((r) => r.id !== payload.routeId));
      setRouteStops((prev) => {
        const next = { ...prev };
        delete next[payload.routeId];
        return next;
      });
      setLocations((prev) => {
        const next = { ...prev };
        delete next[payload.routeId];
        return next;
      });
      setStaleMap((prev) => {
        const next = { ...prev };
        delete next[payload.routeId];
        return next;
      });
      setSelectedRouteId((prev) => (prev === payload.routeId ? null : prev));
    }
  }, []);

  useMonitoringSocket(handleLocationUpdate, handleAlert, handleRouteStatusChanged);

  const sortedRoutes = useMemo(
    () => [...activeRoutes].sort((a, b) => a.name.localeCompare(b.name)),
    [activeRoutes],
  );

  const selectedRoute = useMemo(
    () => activeRoutes.find((r) => r.id === selectedRouteId) ?? null,
    [activeRoutes, selectedRouteId],
  );

  const selectedLocation = selectedRouteId ? locations[selectedRouteId] : null;

  return (
    <div className="map-page">
      <div className="map-header">
        <div className="map-back-group">
          <div>
            <h1 className="map-title">Monitoreo en Vivo</h1>
            <p className="map-location">San Sebastián — Cusco</p>
          </div>
        </div>
        <span className="monitoring-count">
          {loading
            ? 'Cargando...'
            : `${sortedRoutes.length} vehículo(s) activo(s)`}
        </span>
      </div>

      <div className="map-body">
        <div className="map-area">
          {loading ? (
            <div className="map-loading">Cargando mapa...</div>
          ) : sortedRoutes.length === 0 ? (
            <div className="monitoring-empty">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 0 0-3.213-9.193 2.056 2.056 0 0 0-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 0 0-10.026 0 1.106 1.106 0 0 0-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" />
              </svg>
              <p>No hay vehículos en servicio</p>
            </div>
          ) : (
            <MapContainer center={CENTER} zoom={13} style={{ height: '100%', width: '100%' }}>
              <TileLayer url={TILE_URL} attribution={ATTRIBUTION} />
              {selectedLocation && (
                <RecenterMap lat={selectedLocation.latitude} lng={selectedLocation.longitude} />
              )}
              {sortedRoutes.map((route, i) => {
                const stops = routeStops[route.id] ?? [];
                if (stops.length < 2) return null;

                const color = ROUTE_COLORS[i % ROUTE_COLORS.length];
                const positions: [number, number][] = stops.map((s) => [s.latitude, s.longitude]);

                return (
                  <Fragment key={route.id}>
                    <Polyline
                      positions={positions}
                      color={color}
                      weight={4}
                      opacity={0.85}
                    />
                    {stops.map((stop) => (
                      <Marker
                        key={stop.id}
                        position={[stop.latitude, stop.longitude]}
                        icon={stopIcon(stop.order, color)}
                      >
                        <Popup>
                          <strong>{route.name}</strong>
                          {stop.label && <><br /><span style={{ color: '#666' }}>{stop.label}</span></>}
                          <br />
                          <span style={{ color: '#888', fontSize: '11px' }}>Parada {stop.order}</span>
                        </Popup>
                      </Marker>
                    ))}
                  </Fragment>
                );
              })}
              {sortedRoutes.map((route) => {
                const loc = locations[route.id];
                if (!loc) return null;
                const isStale = staleMap[route.id] ?? false;
                return (
                  <Marker
                    key={route.id}
                    position={[loc.latitude, loc.longitude]}
                    icon={vehicleIcon(isStale)}
                    eventHandlers={{
                      click: () => setSelectedRouteId(route.id),
                    }}
                  >
                    <Popup>
                      <strong>{route.name}</strong>
                      <br />
                      <span style={{ color: '#4b5563', fontSize: '0.75rem' }}>
                        {operators[route.operatorId ?? ''] ?? 'Sin operador'}
                      </span>
                      <br />
                      <span style={{ color: isStale ? '#ef4444' : '#22c55e', fontSize: '0.7rem' }}>
                        {fmtTime(loc.createdAt)}
                      </span>
                      <br />
                      <span style={{ color: '#9ca3af', fontSize: '0.65rem' }}>
                        {fmtCoord(loc.latitude)}, {fmtCoord(loc.longitude)}
                      </span>
                    </Popup>
                  </Marker>
                );
              })}
            </MapContainer>
          )}
        </div>

        <aside className="monitoring-panel">
          <div className="panel-section">
            <div className="panel-heading">
              <h2>Vehículos en Ruta</h2>
            </div>
            <div className="panel-list">
              {sortedRoutes.length === 0 ? (
                <p className="panel-empty">Ninguna ruta activa</p>
              ) : (
                sortedRoutes.map((route) => {
                  const loc = locations[route.id];
                  const isStale = staleMap[route.id] ?? false;
                  const ledClass = !loc
                    ? 'route-led--offline'
                    : isStale
                      ? 'route-led--stale'
                      : 'route-led--active';
                  return (
                    <button
                      key={route.id}
                      onClick={() => setSelectedRouteId(route.id)}
                      className={`route-item${selectedRouteId === route.id ? ' route-item--selected' : ''}`}
                    >
                      <div className="route-item-inner">
                        <span className={`route-led ${ledClass}`} />
                        <div className="flex-1 min-w-0">
                          <p className="route-item-name">{route.name}</p>
                          <p className="route-item-meta">
                            {operators[route.operatorId ?? ''] ?? 'Sin operador'}
                            {loc && ` · ${fmtTime(loc.createdAt)}`}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="panel-section" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div className="panel-heading">
              <h2>Alertas ({alerts.length})</h2>
            </div>
            <div className="panel-list">
              {alerts.length === 0 ? (
                <p className="panel-empty">Sin alertas recientes</p>
              ) : (
                alerts.map((alert, idx) => (
                  <div key={`${alert.type}-${alert.routeId}-${idx}`} className="alert-item">
                    <div className="alert-item-inner">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        className={`alert-icon alert-icon--${alert.type}`}
                      >
                        {alert.type === 'deviation' ? (
                          <path fillRule="evenodd" d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25zM12 6a.75.75 0 01.75.75v6a.75.75 0 01-1.5 0v-6A.75.75 0 0112 6zm0 9a.75.75 0 100 1.5.75.75 0 000-1.5z" clipRule="evenodd" />
                        ) : (
                          <path fillRule="evenodd" d="M9.401 3.003c1.155-2 4.043-2 5.197 0l7.355 12.748c1.154 2-.29 4.5-2.599 4.5H4.645c-2.309 0-3.752-2.5-2.598-4.5L9.4 3.004zM12 8.25a.75.75 0 01.75.75v3.75a.75.75 0 01-1.5 0V9a.75.75 0 01.75-.75zm0 8.25a.75.75 0 100-1.5.75.75 0 000 1.5z" clipRule="evenodd" />
                        )}
                      </svg>
                      <div>
                        <p className="alert-message">{alert.message}</p>
                        <p className="alert-route">
                          Ruta: {activeRoutes.find((r) => r.id === alert.routeId)?.name ?? alert.routeId}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {selectedRoute && selectedLocation && (
            <div className="vehicle-detail">
              <div className="vehicle-detail-name">{selectedRoute.name}</div>
              <div className="vehicle-detail-operator">
                {operators[selectedRoute.operatorId ?? ''] ?? 'Sin operador'}
              </div>
              <div className="vehicle-detail-time">
                Última actualización: {fmtTimeFull(selectedLocation.createdAt)}
              </div>
              <div className="vehicle-detail-coords">
                {fmtCoord(selectedLocation.latitude)}, {fmtCoord(selectedLocation.longitude)}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
