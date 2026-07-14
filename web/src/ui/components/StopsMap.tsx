import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import type { RouteStop } from '../../domain/route-stop';
import { CENTER, TILE_URL, ATTRIBUTION } from '../map-constants';

/** Verifica si un punto está dentro de un polígono (algoritmo ray-casting).
 *  El polígono se pasa como pares de coordenadas [latitud, longitud]. */
function pointInPolygon(lat: number, lng: number, polygon: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [yi, xi] = polygon[i];
    const [yj, xj] = polygon[j];
    if ((yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

/** Convierte un polígono de GeoJSON (formato [longitud, latitud])
 *  al formato que Leaflet usa ( [latitud, longitud] ). */
function getPolygonLatLngs(geometry: Record<string, unknown> | null): [number, number][] | null {
  if (!geometry || (geometry.type !== 'Polygon' && geometry.type !== 'MultiPolygon')) return null;
  const coords = (geometry.coordinates as number[][][])[0];
  if (!coords || coords.length < 3) return null;
  return coords.map(([lng, lat]) => [lat, lng] as [number, number]);
}

/** Crea un ícono circular numerado para marcar las paradas en el mapa. */
const numberedIcon = (order: number) =>
  L.divIcon({
    html: `<div style="width:28px;height:28px;border-radius:50%;background:#2D6A2D;color:#fff;
      display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;
      border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.3)">${order}</div>`,
    className: '',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });

interface ClickHandlerProps {
  editMode: boolean;
  adding: boolean;
  onAdd: (lat: number, lng: number) => void;
}

/** Captura los clics en el mapa cuando está en modo edición y agrega una parada en esa posición. */
function ClickHandler({ editMode, adding, onAdd }: ClickHandlerProps) {
  useMapEvents({
    click(e) {
      if (!editMode || adding) return;
      onAdd(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

/** Enfoca el mapa en los límites del polígono de la zona cuando cambia la geometría. */
function ZoneMapFitter({ geometry }: { geometry: Record<string, unknown> | null | undefined }) {
  const map = useMap();
  const latLngs = useMemo(() => getPolygonLatLngs(geometry ?? null), [geometry]);

  useEffect(() => {
    if (latLngs && latLngs.length > 0) {
      const bounds = L.latLngBounds(latLngs);
      map.fitBounds(bounds.pad(0.1));
    }
  }, [latLngs, map]);

  return null;
}

/** Dibuja el polígono de la zona como fondo en el mapa de paradas. */
function ZoneBackground({ geometry }: { geometry: Record<string, unknown> | null }) {
  const map = useMap();
  const layerRef = useRef<L.Polygon | null>(null);

  useEffect(() => {
    if (layerRef.current) {
      map.removeLayer(layerRef.current);
      layerRef.current = null;
    }

    const geo = geometry;
    if (!geo || (geo.type !== 'Polygon' && geo.type !== 'MultiPolygon')) return;

    const coords = (geo.coordinates as number[][][])[0];
    const latlngs = coords.map(([lng, lat]) => [lat, lng] as [number, number]);
    const polygon = L.polygon(latlngs, {
      color: '#2563eb',
      weight: 2,
      opacity: 0.5,
      fillColor: '#2563eb',
      fillOpacity: 0.05,
    });
    polygon.addTo(map);
    layerRef.current = polygon;

    return () => {
      if (layerRef.current) {
        map.removeLayer(layerRef.current);
        layerRef.current = null;
      }
    };
  }, [geometry, map]);

  return null;
}

interface StopsMapProps {
  stops: RouteStop[];
  editMode: boolean;
  onAddStop: (lat: number, lng: number) => Promise<void>;
  onDeleteStop: (stopId: string) => Promise<void>;
  zoneGeometry?: Record<string, unknown> | null;
}

export function StopsMap({ stops, editMode, onAddStop, onDeleteStop, zoneGeometry }: StopsMapProps) {
  const [adding, setAdding] = useState(false);
  const [outsideWarning, setOutsideWarning] = useState<string | null>(null);

  const zoneLatLngs = useMemo(() => getPolygonLatLngs(zoneGeometry ?? null), [zoneGeometry]);

  useEffect(() => {
    setOutsideWarning(null);
  }, [zoneGeometry]);

  const handleAdd = useCallback(async (lat: number, lng: number) => {
    setAdding(true);
    setOutsideWarning(null);
    try {
      await onAddStop(lat, lng);
      if (zoneLatLngs && !pointInPolygon(lat, lng, zoneLatLngs)) {
        setOutsideWarning('⚠️ Esta parada está fuera del polígono de la zona.');
      }
    } finally {
      setAdding(false);
    }
  }, [onAddStop, zoneLatLngs]);

  const polylinePositions: [number, number][] = stops.map((s) => [s.latitude, s.longitude]);

  return (
    <div className="space-y-3">
      <div className="h-72 w-full rounded-lg overflow-hidden border border-gray-200 shadow-sm">
        <MapContainer
          center={CENTER}
          zoom={14}
          style={{ height: '100%', width: '100%', cursor: editMode ? 'crosshair' : '' }}
        >
          <TileLayer url={TILE_URL} attribution={ATTRIBUTION} />
          <ZoneMapFitter geometry={zoneGeometry} />
          <ZoneBackground geometry={zoneGeometry ?? null} />
          <ClickHandler editMode={editMode} adding={adding} onAdd={handleAdd} />
          {stops.length >= 2 && (
            <Polyline positions={polylinePositions} color="#2D6A2D" weight={3} opacity={0.8} />
          )}
          {stops.map((stop) => (
            <Marker
              key={stop.id}
              position={[stop.latitude, stop.longitude]}
              icon={numberedIcon(stop.order)}
            />
          ))}
        </MapContainer>
      </div>

      {editMode && (
        <p className="text-xs text-gray-500 flex items-center gap-1">
          <span className="inline-block w-2 h-2 rounded-full bg-green-700" />
          {adding ? 'Agregando parada...' : 'Haz clic en el mapa para agregar una parada'}
        </p>
      )}

      {outsideWarning && (
        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          {outsideWarning}
        </p>
      )}

      {stops.length > 0 && (
        <div className="space-y-1 max-h-44 overflow-y-auto pr-1">
          {stops.map((stop) => (
            <div
              key={stop.id}
              className="flex items-center justify-between bg-gray-50 rounded-lg px-3 py-2 text-sm"
            >
              <span className="flex items-center gap-2">
                <span className="bg-green-700 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold flex-shrink-0">
                  {stop.order}
                </span>
                <span className="text-gray-600 truncate">
                  {stop.label ?? `Parada ${stop.order}`}
                </span>
              </span>
              {editMode && (
                <button
                  type="button"
                  onClick={() => onDeleteStop(stop.id)}
                  className="text-red-500 hover:text-red-700 text-xs font-medium ml-2 flex-shrink-0"
                >
                  Eliminar
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
