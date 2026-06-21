import { useEffect, useState, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { zoneRepository } from '../../infrastructure/repositories';
import { getAllZones, getZoneById, createZone, updateZone } from '../../application/use-cases/zone.use-cases';
import type { CreateZoneDto } from '../../application/ports/IZoneRepository';
import type { Zone } from '../../domain/zone';
import { ZonePolygonMap } from '../components/ZonePolygonMap';
import { SHIFT_LABEL } from '../map-constants';

const DAYS_OF_WEEK = [
  { value: 'Lunes', label: 'Lunes' },
  { value: 'Martes', label: 'Martes' },
  { value: 'Miércoles', label: 'Miércoles' },
  { value: 'Jueves', label: 'Jueves' },
  { value: 'Viernes', label: 'Viernes' },
  { value: 'Sábado', label: 'Sábado' },
  { value: 'Domingo', label: 'Domingo' },
] as const;

/** Según la hora (formato 24h), asigna el turno:
 *  5-11 → mañana, 12-17 → tarde, 18-4 → noche. */
function getShiftFromTime(time: string): 'morning' | 'afternoon' | 'night' {
  if (!time) return 'morning';
  const hour = parseInt(time.split(':')[0], 10);
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 18) return 'afternoon';
  return 'night';
}

/** Convierte un string de días separados por coma en un arreglo. */
function parseDaysString(days: string): string[] {
  return days.split(',').map((d) => d.trim()).filter(Boolean);
}

/** Une un arreglo de días en un string separado por coma. */
function daysToString(days: string[]): string {
  return days.join(', ');
}

const fetchAllZones = getAllZones(zoneRepository);
const fetchZoneById = getZoneById(zoneRepository);
const createNewZone = createZone(zoneRepository);
const updateExistingZone = updateZone(zoneRepository);

export function ZoneFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [form, setForm] = useState<CreateZoneDto>({
    number: 1,
    name: 'Zona 01',
    collectionDays: '',
    collectionTime: '',
    shift: 'morning',
    neighborhoods: [],
    geometry: undefined,
  });

  const [neighborhoodsInput, setNeighborhoodsInput] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const existingZones = await fetchAllZones();
      if (id) {
        const zone: Zone = await fetchZoneById(id);
        setForm({
          number: zone.number,
          name: zone.name,
          collectionDays: zone.collectionDays,
          collectionTime: zone.collectionTime,
          shift: zone.shift,
          neighborhoods: zone.neighborhoods,
          geometry: zone.geometry ?? undefined,
        });
        setNeighborhoodsInput(zone.neighborhoods.join(', '));
      } else {
        const maxNumber = existingZones.reduce((max, z) => Math.max(max, z.number), 0);
        const nextNumber = maxNumber + 1;
        const padded = String(nextNumber).padStart(2, '0');
        setForm({
          number: nextNumber,
          name: `Zona ${padded}`,
          collectionDays: '',
          collectionTime: '',
          shift: 'morning',
          neighborhoods: [],
          geometry: undefined,
        });
      }
    } catch {
      if (id) setFormError('No se pudo cargar la zona');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const selectedDays = parseDaysString(form.collectionDays);

  const toggleDay = (day: string) => {
    const exists = selectedDays.includes(day);
    const updated = exists
      ? selectedDays.filter((d) => d !== day)
      : [...selectedDays, day];
    setForm({ ...form, collectionDays: daysToString(updated) });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    if (selectedDays.length === 0) {
      setFormError('Selecciona al menos un día de recolección');
      setSubmitting(false);
      return;
    }

    const barrios = neighborhoodsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (barrios.length === 0) {
      setFormError('Ingresa al menos un barrio');
      setSubmitting(false);
      return;
    }

    const dto: CreateZoneDto = {
      ...form,
      neighborhoods: barrios,
    };

    try {
      if (isEdit && id) {
        await updateExistingZone(id, dto);
        navigate('/zones', { state: { success: `Zona "${form.name}" actualizada con éxito` } });
      } else {
        await createNewZone(dto);
        navigate('/zones', { state: { success: `Zona "${form.name}" creada con éxito` } });
      }
    } catch (err: unknown) {
      const axiosError = err as { response?: { data?: { message?: string } } };
      setFormError(axiosError.response?.data?.message ?? 'Error al guardar la zona');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTimeChange = (time: string) => {
    const shift = getShiftFromTime(time);
    setForm({ ...form, collectionTime: time, shift });
  };

  const handleNumberChange = (value: number) => {
    const num = Math.min(99, Math.max(1, value || 1));
    const padded = String(num).padStart(2, '0');
    setForm({
      ...form,
      number: num,
      name: `Zona ${padded}`,
    });
  };

  if (loading) {
    return (
      <div className="zone-form-page">
        <div className="card">
          <div className="spinner-container">
            <div className="spinner" />
            <p>Cargando zona...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="zone-form-page">
      <div className="zone-form-header">
        <div>
          <h1>{isEdit ? 'Editar Zona' : 'Nueva Zona de Recolección'}</h1>
          <p>{isEdit ? 'Modifica los datos de la zona de recolección.' : 'Registra una nueva zona para el distrito de San Sebastián.'}</p>
        </div>
      </div>

      <div className="zone-form-content">
        <form onSubmit={handleSubmit} className="zone-form-card">
          {formError && (
            <div className="form-error">
              <span>⚠️</span> {formError}
            </div>
          )}

          <div className="form-grid">
            <div>
              <label className="form-label">Número de Zona *</label>
              <input
                type="number"
                required
                min={1}
                max={99}
                value={form.number}
                onChange={(e) => handleNumberChange(parseInt(e.target.value, 10))}
                className="form-input"
              />
            </div>

            <div>
              <label className="form-label">Nombre de la Zona</label>
              <input
                type="text"
                placeholder="Se genera automáticamente"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="form-input"
              />
              <p className="form-hint">Se genera automáticamente según el número. Puedes personalizarlo.</p>
            </div>

            <div>
              <label className="form-label">Días de Recolección *</label>
              <div className="days-grid">
                {DAYS_OF_WEEK.map((day) => (
                  <label key={day.value} className={`day-chip ${selectedDays.includes(day.value) ? 'day-chip--selected' : ''}`}>
                    <input
                      type="checkbox"
                      checked={selectedDays.includes(day.value)}
                      onChange={() => toggleDay(day.value)}
                      className="sr-only"
                    />
                    {day.label}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="form-label">Horario *</label>
              <input
                type="time"
                required
                value={form.collectionTime}
                onChange={(e) => handleTimeChange(e.target.value)}
                className="form-input"
              />
              {form.collectionTime && (
                <p className="form-hint mt-1">
                  Turno: <span className="font-bold">{SHIFT_LABEL[form.shift]}</span>
                </p>
              )}
            </div>

            <div>
              <label className="form-label">Turno</label>
              <div className="mt-2">
                <span className={`badge shift-badge--${form.shift}`}>
                  {SHIFT_LABEL[form.shift]}
                </span>
              </div>
              <p className="form-hint">Se calcula automáticamente según la hora.</p>
            </div>

            <div>
              <label className="form-label">Barrios *</label>
              <input
                type="text"
                required
                placeholder="Ej. Barrio A, Barrio B, Barrio C"
                value={neighborhoodsInput}
                onChange={(e) => setNeighborhoodsInput(e.target.value)}
                className="form-input"
              />
              <p className="form-hint">Ingresa los barrios separados por coma.</p>
            </div>
          </div>

          <ZonePolygonMap
            geometry={form.geometry ?? null}
            onChange={(geo) => setForm((prev) => ({ ...prev, geometry: geo ?? undefined }))}
          />

          <div className="form-actions">
            <button
              type="button"
              onClick={() => navigate('/zones')}
              className="flex-1 border border-gray-200 hover:bg-gray-50 text-gray-600 font-bold py-3 rounded-xl transition-all text-sm cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary flex-1 justify-center py-3"
            >
              {submitting ? 'Guardando...' : isEdit ? 'Guardar Cambios' : 'Crear Zona'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
