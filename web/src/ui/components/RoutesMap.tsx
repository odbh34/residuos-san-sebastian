import { Fragment } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Popup } from 'react-leaflet';
import L from 'leaflet';
import type { Route } from '../../domain/route';
import type { RouteStop } from '../../domain/route-stop';
import { CENTER, TILE_URL, ATTRIBUTION } from '../map-constants';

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

interface RoutesMapProps {
  routes: Route[];
  routeStops: Record<string, RouteStop[]>;
  onRouteClick?: (route: Route) => void;
  vehicleTrace?: [number, number][];
  selectedRouteId?: string;
}

export function RoutesMap({ routes, routeStops, onRouteClick, vehicleTrace, selectedRouteId }: RoutesMapProps) {
  const displayRoutes = selectedRouteId
    ? routes.filter((r) => r.id === selectedRouteId)
    : routes;

  return (
    <MapContainer center={CENTER} zoom={13} style={{ height: '100%', width: '100%' }}>
      <TileLayer url={TILE_URL} attribution={ATTRIBUTION} />

      {vehicleTrace && vehicleTrace.length >= 2 && (
        <Polyline
          positions={vehicleTrace}
          color="#3b82f6"
          weight={6}
          opacity={0.7}
        />
      )}

      {displayRoutes.map((route, i) => {
        const stops = routeStops[route.id] ?? [];
        if (stops.length === 0) return null;

        const color = ROUTE_COLORS[i % ROUTE_COLORS.length];

        return (
          <Fragment key={route.id}>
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
    </MapContainer>
  );
}
