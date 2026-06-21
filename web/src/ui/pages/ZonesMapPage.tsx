import { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { zoneRepository, routeRepository } from '../../infrastructure/repositories';
import { getAllZones } from '../../application/use-cases/zone.use-cases';
import { getAllRoutes } from '../../application/use-cases/route.use-cases';
import { MapContainer, TileLayer } from 'react-leaflet';
import { ZoneGeoLayer } from '../components/ZoneGeoLayer';
import type { Zone } from '../../domain/zone';
import type { Route } from '../../domain/route';
import { CENTER, TILE_URL, ATTRIBUTION, SHIFT_LABEL } from '../map-constants';

const fetchAllZones = getAllZones(zoneRepository);
const fetchAllRoutes = getAllRoutes(routeRepository);

export function ZonesMapPage() {
  const [zones, setZones] = useState<Zone[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [selected, setSelected] = useState<Zone | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const load = async () => {
      const [zoneData, routeData] = await Promise.all([fetchAllZones(), fetchAllRoutes()]);
      setZones(zoneData);
      setRoutes(routeData);
      setLoading(false);
    };
    void load();
  }, []);

  /** Rutas activas (pendientes o en progreso) agrupadas por zona. */
  const activeRoutesByZone = useMemo(() => {
    const map: Record<string, number> = {};
    for (const r of routes) {
      if ((r.status === 'pending' || r.status === 'in_progress') && r.zoneId) {
        map[r.zoneId] = (map[r.zoneId] ?? 0) + 1;
      }
    }
    return map;
  }, [routes]);

  /** Selecciona o deselecciona una zona del listado al hacer clic en el mapa o en la lista lateral. */
  const handleZoneClick = useCallback((zone: Zone) => {
    setSelected((prev) => (prev?.id === zone.id ? null : zone));
  }, []);

  const zonesWithGeom = zones.filter(
    (z) => z.geometry?.type === 'Polygon' || z.geometry?.type === 'MultiPolygon',
  );

  return (
    <div className="map-page">
      <div className="map-header">
        <div className="map-back-group">
          <button onClick={() => navigate('/zones')} className="btn-back" aria-label="Volver">←</button>
          <div>
            <h1 className="map-title">Mapa de Zonas</h1>
            <p className="map-location">San Sebastián — Cusco</p>
          </div>
        </div>
        <span className="zones-map-count">
          {loading ? 'Cargando...' : `${zonesWithGeom.length} zona(s)`}
        </span>
      </div>

      <div className="map-body">
        <div className="map-area">
          {loading ? (
            <div className="map-loading">Cargando mapa...</div>
          ) : (
            <MapContainer center={CENTER} zoom={13} style={{ height: '100%', width: '100%' }}>
              <TileLayer url={TILE_URL} attribution={ATTRIBUTION} />
              {zonesWithGeom.length > 0 && (
                <ZoneGeoLayer zones={zonesWithGeom} onZoneClick={handleZoneClick} activeRoutesByZone={activeRoutesByZone} />
              )}
            </MapContainer>
          )}
        </div>

        <aside className="zones-map-panel">
          <div className="panel-heading">
            <h2>Zonas de Recolección</h2>
          </div>
          <div className="panel-list">
            {zones.length === 0 ? (
              <p className="panel-empty">No hay zonas registradas</p>
            ) : (
              zones.map((zone) => {
                const isSelected = selected?.id === zone.id;
                return (
                  <button
                    key={zone.id}
                    onClick={() => handleZoneClick(zone)}
                    className={`zone-item${isSelected ? ' zone-item--selected' : ''}`}
                  >
                    <div className="zone-item-inner">
                      <span className="zone-number-badge-sm">{String(zone.number).padStart(2, '0')}</span>
                      <div className="flex-1 min-w-0">
                        <p className="zone-item-name">{zone.name}</p>
                        <p className="zone-item-schedule">{zone.collectionDays} · {zone.collectionTime}</p>
                        <div className="zone-item-meta">
                          <span>{SHIFT_LABEL[zone.shift]}</span>
                          <span className="dot-sep">·</span>
                          <span>{activeRoutesByZone[zone.id] ?? 0} ruta(s)</span>
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {selected && (
            <div className="zone-detail">
              <div className="zone-detail-header">
                <span className="zone-number-badge-md">{String(selected.number).padStart(2, '0')}</span>
                <div>
                  <p className="zone-detail-name">{selected.name}</p>
                  <p className="zone-detail-shift">{SHIFT_LABEL[selected.shift]}</p>
                </div>
              </div>
              <div className="zone-detail-info">
                <div className="zone-detail-row">
                  <span className="zone-detail-label">Días</span>
                  <span className="zone-detail-value">{selected.collectionDays}</span>
                </div>
                <div className="zone-detail-row">
                  <span className="zone-detail-label">Horario</span>
                  <span className="zone-detail-value">{selected.collectionTime}</span>
                </div>
                <div className="zone-detail-row">
                  <span className="zone-detail-label">Barrios</span>
                  <span className="zone-detail-value">{selected.neighborhoods.length}</span>
                </div>
                <div className="zone-detail-row">
                  <span className="zone-detail-label">Rutas activas</span>
                  <span className="zone-detail-value">{activeRoutesByZone[selected.id] ?? 0}</span>
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
