import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import type { Zone } from '../../domain/zone';
import { SHIFT_LABEL } from '../map-constants';

interface ZoneGeoLayerProps {
  zones: Zone[];
  onZoneClick?: (zone: Zone) => void;
  activeRoutesByZone?: Record<string, number>;
}

const PALETTE = [
  '#2563eb', '#dc2626', '#16a34a', '#ca8a04', '#9333ea',
  '#0891b2', '#db2777', '#ea580c', '#4f46e5', '#65a30d',
  '#0d9488', '#b91c1c', '#1d4ed8', '#a21caf', '#b45309',
  '#15803d', '#831843',
];

/** Dibuja todas las zonas en el mapa. Cada zona se pinta con un color distinto.
 *  Al hacer clic en una zona se muestra un popup con su información y se ejecuta onZoneClick si está definido. */
export function ZoneGeoLayer({ zones, onZoneClick, activeRoutesByZone }: ZoneGeoLayerProps) {
  const map = useMap();
  const layerRef = useRef<L.GeoJSON | null>(null);

  useEffect(() => {
    if (layerRef.current) {
      map.removeLayer(layerRef.current);
    }

    const zonesWithGeo = zones.filter((z) => z.geometry?.type === 'Polygon' || z.geometry?.type === 'MultiPolygon');

    if (zonesWithGeo.length === 0) return;

    const geoLayer = L.geoJSON(
      zonesWithGeo.map((z) => ({
        type: 'Feature',
        properties: { zoneId: z.id, name: z.name },
        geometry: z.geometry,
      })),
      {
        style(feature) {
          const idx = zonesWithGeo.findIndex((z) => z.id === feature?.properties?.zoneId);
          const color = PALETTE[idx % PALETTE.length];
          return {
            color,
            weight: 2,
            opacity: 0.8,
            fillColor: color,
            fillOpacity: 0.15,
          };
        },
        onEachFeature(feature, layer) {
          const zone = zonesWithGeo.find((z) => z.id === feature.properties?.zoneId);
          if (zone) {
            const color = PALETTE[zonesWithGeo.findIndex((z) => z.id === zone.id) % PALETTE.length];
            layer.bindPopup(`
              <div style="font-family:system-ui,sans-serif;min-width:160px">
                <strong style="font-size:0.95rem;color:${color}">${zone.name}</strong>
                <div style="margin-top:0.375rem;font-size:0.8rem;color:#374151">
                  <div>Días: ${zone.collectionDays}</div>
                  <div>Horario: ${zone.collectionTime}</div>
                  <div>Turno: ${SHIFT_LABEL[zone.shift]}</div>
                  <div>Rutas activas: ${activeRoutesByZone?.[zone.id] ?? 0}</div>
                </div>
              </div>
            `);
            if (onZoneClick) {
              layer.on('click', () => onZoneClick(zone));
            }
          }
        },
      },
    );

    geoLayer.addTo(map);
    layerRef.current = geoLayer;

    return () => {
      if (layerRef.current) {
        map.removeLayer(layerRef.current);
        layerRef.current = null;
      }
    };
  }, [zones, map, onZoneClick]);

  return null;
}
