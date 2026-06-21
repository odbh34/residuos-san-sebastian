import { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import { CENTER, TILE_URL, ATTRIBUTION } from '../map-constants';

interface ZonePolygonMapProps {
  geometry: Record<string, unknown> | null;
  onChange: (geoJson: Record<string, unknown> | null) => void;
  readonly?: boolean;
}

/** Si el objeto es un Feature de GeoJSON, extrae solo la geometría.
 *  Si ya es una geometría directa, la devuelve sin cambios. */
const getGeometry = (g: Record<string, unknown> | null): Record<string, unknown> | null => {
  if (!g) return null;
  if (g.type === 'Feature') return (g as any).geometry as Record<string, unknown>;
  return g;
};

/** Configura los controles de dibujo (leaflet-draw). Permite dibujar, editar o borrar un polígono y notifica los cambios al formulario. */
function DrawControl({ geometry, onChange, readonly }: ZonePolygonMapProps) {
  const map = useMap();
  const drawnRef = useRef<L.FeatureGroup | null>(null);
  const [drawError, setDrawError] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const drawnItems = new L.FeatureGroup();
    map.addLayer(drawnItems);
    drawnRef.current = drawnItems;

    if (readonly) {
      setReady(true);
      return () => {
        map.removeLayer(drawnItems);
      };
    }

    try {
      const DrawCtor = (L.Control as any).Draw;
      if (typeof DrawCtor !== 'function') {
        setDrawError(true);
        map.removeLayer(drawnItems);
        return;
      }

      const drawControl = new DrawCtor({
        edit: {
          featureGroup: drawnItems,
        },
        draw: {
          polygon: true,
          polyline: false,
          rectangle: false,
          circle: false,
          circlemarker: false,
          marker: false,
        },
      }) as L.Control;
      map.addControl(drawControl);

      const extractGeometry = (layer: L.Layer): Record<string, unknown> => {
        const feature = (layer as any).toGeoJSON() as Record<string, unknown>;
        if (feature && typeof feature === 'object' && (feature as any).type === 'Feature') {
          return (feature as any).geometry as Record<string, unknown>;
        }
        return feature;
      };

      map.on('draw:created', (e: any) => {
        drawnItems.clearLayers();
        drawnItems.addLayer(e.layer);
        onChange(extractGeometry(e.layer));
      });

      map.on('draw:deleted', () => {
        onChange(null);
      });

      map.on('draw:edited', () => {
        const layers: L.Layer[] = [];
        drawnItems.eachLayer((l) => layers.push(l));
        if (layers.length > 0) {
          onChange(extractGeometry(layers[0]));
        } else {
          onChange(null);
        }
      });

      setReady(true);

      return () => {
        map.removeLayer(drawnItems);
        map.removeControl(drawControl);
      };
    } catch {
      setDrawError(true);
      map.removeLayer(drawnItems);
    }
  }, []);

  useEffect(() => {
    if (!ready || !drawnRef.current) return;
    drawnRef.current.clearLayers();
    const geo = getGeometry(geometry);
    if (geo?.type === 'Polygon' || geo?.type === 'MultiPolygon') {
      const coords = geo.coordinates as number[][][];
      const latlngs = coords[0].map(([lng, lat]) => [lat, lng] as [number, number]);
      const polygon = L.polygon(latlngs, {
        color: '#2563eb',
        weight: 2,
        opacity: 0.7,
        fillColor: '#2563eb',
        fillOpacity: 0.08,
      });
      polygon.addTo(drawnRef.current);
      try {
        map.fitBounds(polygon.getBounds().pad(0.1));
      } catch {
        // ignore fitBounds errors
      }
    }
  }, [geometry, ready]);

  if (drawError) {
    return (
      <div className="zone-polygon-map-error">
        No se pudo cargar el editor de polígonos.
      </div>
    );
  }

  return null;
}

/** Renderiza el mapa con el control para dibujar polígonos. Si está en modo solo lectura, no muestra el control de dibujo. */
export function ZonePolygonMap(props: ZonePolygonMapProps) {
  return (
    <div className="zone-polygon-map">
      <MapContainer center={CENTER} zoom={14} className="zone-polygon-map-container">
        <TileLayer url={TILE_URL} attribution={ATTRIBUTION} />
        <DrawControl {...props} />
      </MapContainer>
      {!props.readonly && (
        <p className="zone-polygon-map-hint">
          Dibuja el polígono de la zona en el mapa. Arrastra los vértices para ajustar.
        </p>
      )}
    </div>
  );
}
