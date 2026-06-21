import { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { zoneRepository } from '../../infrastructure/repositories';
import { getAllZones, deleteZone } from '../../application/use-cases/zone.use-cases';
import type { Zone, Shift } from '../../domain/zone';
import { SHIFT_LABEL } from '../map-constants';

const fetchZones = getAllZones(zoneRepository);
const removeZone = deleteZone(zoneRepository);

export function ZonesPage() {
  const [zones, setZones] = useState<Zone[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState('');
  const [shiftFilter, setShiftFilter] = useState<Shift | 'all'>('all');

  const [flash, setFlash] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const navigate = useNavigate();
  const location = useLocation();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchZones();
      setZones(data);
    } catch (err) {
      console.error('Error al cargar zonas:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  /** Muestra un mensaje flotante por unos segundos (verde para éxito, rojo para error). */
  const showFlash = (text: string, type: 'success' | 'error' = 'success') => {
    setFlash({ text, type });
    setTimeout(() => setFlash(null), 4000);
  };

  useEffect(() => {
    const msg = (location.state as { success?: string; error?: string } | null)?.success;
    const err = (location.state as { success?: string; error?: string } | null)?.error;
    if (msg) {
      showFlash(msg, 'success');
      window.history.replaceState({}, document.title);
    } else if (err) {
      showFlash(err, 'error');
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  /** Pide confirmación y elimina una zona. Actualiza la lista sin recargar la página. */
  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`¿Eliminar la zona "${name}"? Esta acción no se puede deshacer.`)) return;
    try {
      await removeZone(id);
      setZones((prev) => prev.filter((z) => z.id !== id));
      showFlash(`Zona "${name}" eliminada con éxito`);
    } catch (err: unknown) {
      const axiosError = err as { response?: { data?: { message?: string } } };
      showFlash(axiosError.response?.data?.message ?? 'Error al eliminar la zona. Inténtalo de nuevo.', 'error');
    }
  };

  const filteredZones = useMemo(() => {
    return zones.filter((zone) => {
      const matchesSearch =
        zone.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        zone.neighborhoods.some((n) => n.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesShift = shiftFilter === 'all' || zone.shift === shiftFilter;
      return matchesSearch && matchesShift;
    });
  }, [zones, searchTerm, shiftFilter]);

  return (
    <div className="zones-page">
      <div className="zones-header">
        <div>
          <h1>Gestión de Zonas</h1>
          <p>Administra las zonas de recolección del distrito de San Sebastián.</p>
        </div>
        <div className="zones-header-actions">
          <button onClick={() => navigate('/zones/map')} className="btn-secondary">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
              <path d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0z" />
              <path d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0z" />
            </svg>
            Mapa de Zonas
          </button>
          <button onClick={() => navigate('/zones/new')} className="btn-primary">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
              <path fillRule="evenodd" d="M12 3.75a.75.75 0 01.75.75v6.75h6.75a.75.75 0 010 1.5h-6.75v6.75a.75.75 0 01-1.5 0v-6.75H4.5a.75.75 0 010-1.5h6.75V4.5a.75.75 0 01.75-.75z" clipRule="evenodd" />
            </svg>
            Nueva zona
          </button>
        </div>
      </div>

      {flash && (
        <div className={`flash-banner flash-banner--${flash.type}`}>
          <span>{flash.type === 'success' ? '✅' : '❌'}</span> {flash.text}
        </div>
      )}

      <div className="zones-content">
        <div className="filters-bar">
          <div className="filters-inputs">
            <div className="search-wrapper">
              <span className="search-icon">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                  <path fillRule="evenodd" d="M10.5 3.75a6.75 6.75 0 100 13.5 6.75 6.75 0 000-13.5zM2.25 10.5a8.25 8.25 0 1114.59 5.28l4.69 4.69a.75.75 0 11-1.06 1.06l-4.69-4.69A8.25 8.25 0 012.25 10.5z" clipRule="evenodd" />
                </svg>
              </span>
              <input
                type="text"
                placeholder="Buscar por nombre o barrio..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="form-input"
              />
            </div>
            <div className="filter-select-wrap">
               <select value={shiftFilter} onChange={(e) => setShiftFilter(e.target.value as Shift | 'all')} className="form-select">
                <option value="all">Todos los turnos</option>
                <option value="morning">Mañana</option>
                <option value="afternoon">Tarde</option>
                <option value="night">Noche</option>
              </select>
            </div>
          </div>
          <div className="filters-count">Mostrando {filteredZones.length} de {zones.length} zonas</div>
        </div>

        {loading ? (
          <div className="card">
            <div className="spinner-container">
              <div className="spinner" />
              <p>Cargando zonas...</p>
            </div>
          </div>
        ) : filteredZones.length === 0 ? (
          <div className="card mx-auto mt-6 max-w-xl">
            <div className="empty-state">
              <div className="empty-icon">🗺️</div>
              <h3>No se encontraron zonas</h3>
              <p>Intenta cambiar los términos de búsqueda o el filtro aplicado.</p>
              <button onClick={() => navigate('/zones/new')} className="btn-primary mt-6 inline-flex">
                + Registrar Nueva Zona
              </button>
            </div>
          </div>
        ) : (
          <div className="data-table-wrapper">
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="table-head-cell">N°</th>
                    <th className="table-head-cell">Nombre</th>
                    <th className="table-head-cell">Días de Recolección</th>
                    <th className="table-head-cell">Horario</th>
                    <th className="table-head-cell">Turno</th>
                    <th className="table-head-cell">Barrios</th>
                    <th className="table-head-cell text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredZones.map((zone) => (
                    <tr key={zone.id} className="table-row">
                      <td className="table-cell">
                        <span className="zone-number-badge">{String(zone.number).padStart(2, '0')}</span>
                      </td>
                      <td className="table-cell">
                        <div className="font-bold text-gray-800 text-base">{zone.name}</div>
                      </td>
                      <td className="table-cell text-gray-600 font-medium">{zone.collectionDays}</td>
                      <td className="table-cell text-gray-600 font-medium">{zone.collectionTime}</td>
                      <td className="table-cell">
                        <span className={`badge shift-badge--${zone.shift}`}>
                          {SHIFT_LABEL[zone.shift]}
                        </span>
                      </td>
                      <td className="table-cell">
                        <div className="flex flex-wrap gap-1.5">
                          {zone.neighborhoods.map((n, i) => (
                            <span key={i} className="neighborhood-pill">{n}</span>
                          ))}
                        </div>
                      </td>
                      <td className="table-cell-right">
                        <div className="table-actions">
                          <button
                            onClick={() => navigate(`/zones/${zone.id}/edit`)}
                            className="btn-ghost btn-ghost--edit"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                              <path d="M21.731 2.269a2.625 2.625 0 00-3.712 0l-1.157 1.157 3.712 3.712 1.157-1.157a2.625 2.625 0 000-3.712zM19.513 8.199l-3.712-3.712-12.15 12.15a5.25 5.25 0 00-1.32 2.214l-.8 2.685a.75.75 0 00.933.933l2.685-.8a5.25 5.25 0 002.214-1.32L19.513 8.2z" />
                            </svg>
                            Editar
                          </button>
                          <button
                            onClick={() => void handleDelete(zone.id, zone.name)}
                            className="btn-ghost btn-ghost--delete"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                              <path fillRule="evenodd" d="M16.5 4.478v.227a48.816 48.816 0 013.878.512.75.75 0 11-.256 1.478l-.209-.035-1.005 13.07a3 3 0 01-2.991 2.77H8.084a3 3 0 01-2.991-2.77L4.087 6.66l-.209.035a.75.75 0 01-.256-1.478A48.567 48.567 0 017.5 4.705v-.227c0-1.564 1.213-2.9 2.816-2.951a52.662 52.662 0 013.369 0c1.603.051 2.815 1.387 2.815 2.951zm-6.136-1.452a51.196 51.196 0 013.273 0C14.39 3.02 15 3.668 15 4.478v.113a49.488 49.488 0 00-6 0v-.113c0-.81.609-1.46 1.364-1.52zM9 10.5a.75.75 0 01.75.75v6.75a.75.75 0 01-1.5 0v-6.75a.75.75 0 01.75-.75zm5.25.75a.75.75 0 00-1.5 0v6.75a.75.75 0 001.5 0v-6.75z" clipRule="evenodd" />
                            </svg>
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
      </div>
    </div>
  );
}
