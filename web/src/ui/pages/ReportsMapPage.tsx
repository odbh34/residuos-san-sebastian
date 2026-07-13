import { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import type { Report, ReportStatus } from '../../domain/report';
import type { User } from '../../domain/user';
import axiosClient from '../../infrastructure/http/axiosClient';
import { CENTER, TILE_URL, ATTRIBUTION } from '../map-constants';

const fmt = (n: unknown) => {
  const v = Number(n);
  return Number.isNaN(v) ? '0.0000' : v.toFixed(4);
};

const STATUS_LABEL: Record<ReportStatus, string> = {
  pendiente: 'Pendiente',
  en_proceso: 'En Proceso',
  resuelto: 'Resuelto',
};

const STATUS_COLOR: Record<ReportStatus, string> = {
  pendiente: '#f59e0b',
  en_proceso: '#3b82f6',
  resuelto: '#22c55e',
};

const reportIcon = (status: ReportStatus, isSelected = false) => {
  const size = isSelected ? 36 : 28;
  const half = size / 2;
  const border = isSelected ? 4 : 3;
  const borderColor = isSelected ? '#ef4444' : '#fff';
  const fontSize = isSelected ? 16 : 14;
  const shadow = isSelected
    ? '0 0 0 3px rgba(239,68,68,.35), 0 2px 6px rgba(0,0,0,.3)'
    : '0 2px 6px rgba(0,0,0,.3)';
  return L.divIcon({
    html: `<div style="width:${size}px;height:${size}px;border-radius:50%;background:${STATUS_COLOR[status]};color:#fff;
      display:flex;align-items:center;justify-content:center;font-size:${fontSize}px;font-weight:700;
      border:${border}px solid ${borderColor};box-shadow:${shadow}">!</div>`,
    className: '',
    iconSize: [size, size],
    iconAnchor: [half, half],
  });
};

interface RecenterProps {
  lat: number;
  lng: number;
  zoom: number;
}

function RecenterMap({ lat, lng, zoom }: RecenterProps) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], zoom, { animate: true });
  }, [map, lat, lng, zoom]);
  return null;
}

export function ReportsMapPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [citizens, setCitizens] = useState<User[]>([]);
  const [selected, setSelected] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();

  const focusReportId = (location.state as { focusReportId?: string } | null)?.focusReportId ?? null;

  useEffect(() => {
    const load = async () => {
      try {
        const [reportsRes, usersRes] = await Promise.all([
          axiosClient.get<Report[]>('/reports'),
          axiosClient.get<User[]>('/users'),
        ]);
        setReports(reportsRes.data);
        setCitizens(usersRes.data.filter((u) => u.role === 'citizen'));
      } catch (err) {
        console.error('Error al cargar reportes:', err);
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  useEffect(() => {
    if (focusReportId && reports.length > 0) {
      const found = reports.find((r) => r.id === focusReportId && r.latitude !== 0 && r.longitude !== 0);
      if (found) setSelected(found);
    }
  }, [focusReportId, reports]);

  const getCitizenName = useCallback(
    (citizenId: string) =>
      citizens.find((c) => c.id === citizenId)?.name ?? 'Ciudadano desconocido',
    [citizens],
  );

  const handleReportClick = useCallback((report: Report) => {
    setSelected((prev) => (prev?.id === report.id ? null : report));
  }, []);

  const reportsWithCoords = useMemo(
    () => reports.filter((r) => r.latitude !== 0 && r.longitude !== 0),
    [reports],
  );

  return (
    <div className="map-page">
      <div className="map-header">
        <div className="map-back-group">
          <button onClick={() => navigate('/reports')} className="btn-back" aria-label="Volver">←</button>
          <div>
            <h1 className="map-title">Mapa de Reportes</h1>
            <p className="map-location">San Sebastián — Cusco</p>
          </div>
        </div>
        <span className="reports-map-count">
          {loading ? 'Cargando...' : `${reportsWithCoords.length} reporte(s) en mapa`}
        </span>
      </div>

      <div className="map-body">
        <div className="map-area">
          {loading ? (
            <div className="map-loading">Cargando mapa...</div>
          ) : (
            <MapContainer center={CENTER} zoom={13} style={{ height: '100%', width: '100%' }}>
              <TileLayer url={TILE_URL} attribution={ATTRIBUTION} />
              {selected && selected.latitude !== 0 && selected.longitude !== 0 && (
                <RecenterMap lat={selected.latitude} lng={selected.longitude} zoom={16} />
              )}
              {reportsWithCoords.map((report) => {
                const isSelected = selected?.id === report.id;
                return (
                  <Marker
                    key={report.id + (isSelected ? '-sel' : '')}
                    position={[report.latitude, report.longitude]}
                    icon={reportIcon(report.status, isSelected)}
                    eventHandlers={{ click: () => handleReportClick(report) }}
                  >
                    <Popup>
                      <strong>{getCitizenName(report.citizenId)}</strong>
                      <br />
                      <span style={{ color: STATUS_COLOR[report.status], fontWeight: 600 }}>
                        {STATUS_LABEL[report.status]}
                      </span>
                      {report.description && (
                        <>
                          <br />
                          <span style={{ color: '#666', fontSize: '12px' }}>{report.description}</span>
                        </>
                      )}
                      <br />
                      <span style={{ color: '#888', fontSize: '11px' }}>
                        {new Date(report.createdAt).toLocaleDateString('es-PE')}
                      </span>
                    </Popup>
                  </Marker>
                );
              })}
            </MapContainer>
          )}
        </div>

        <aside className="reports-map-panel">
          <div className="panel-heading">
            <h2>Reportes Ciudadanos</h2>
          </div>
          <div className="panel-list">
            {reports.length === 0 ? (
              <p className="panel-empty">No hay reportes registrados</p>
            ) : (
              reports.map((report) => {
                const isSelected = selected?.id === report.id;
                return (
                  <button
                    key={report.id}
                    onClick={() => handleReportClick(report)}
                    className={`report-item${isSelected ? ' report-item--selected' : ''}`}
                  >
                    <div className="report-item-inner">
                      <span
                        className="report-item-dot"
                        style={{ background: STATUS_COLOR[report.status] }}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="report-item-name">{getCitizenName(report.citizenId)}</p>
                        <p className="report-item-date">
                          {new Date(report.createdAt).toLocaleDateString('es-PE', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                        <div className="report-item-meta">
                          <span style={{ color: STATUS_COLOR[report.status], fontWeight: 600 }}>
                            {STATUS_LABEL[report.status]}
                          </span>
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {selected && (
            <div className="report-detail">
              <div className="report-detail-name">{getCitizenName(selected.citizenId)}</div>
              <div
                className="report-detail-status"
                style={{ color: STATUS_COLOR[selected.status] }}
              >
                {STATUS_LABEL[selected.status]}
              </div>
              {selected.description && (
                <div className="report-detail-desc">"{selected.description}"</div>
              )}
              <div className="report-detail-meta">
                {new Date(selected.createdAt).toLocaleDateString('es-PE', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })} · {fmt(selected.latitude)}, {fmt(selected.longitude)}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
