import { useEffect, useState, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { routeRepository, zoneRepository, routeStopRepository } from '../../infrastructure/repositories';
import { getRouteById, createRoute, updateRoute } from '../../application/use-cases/route.use-cases';
import { getAllZones } from '../../application/use-cases/zone.use-cases';
import { getRouteStops, addRouteStop, deleteRouteStop } from '../../application/use-cases/route-stop.use-cases';
import { StopsMap } from '../components/StopsMap';
import type { Zone } from '../../domain/zone';
import type { Route } from '../../domain/route';
import type { RouteStop } from '../../domain/route-stop';
import type { User } from '../../domain/user';
import axiosClient from '../../infrastructure/http/axiosClient';

interface FormState {
  name: string;
  description: string;
  zoneId: string;
  scheduledDate: string;
  scheduledTime: string;
  operatorId: string;
}

const EMPTY: FormState = {
  name: '', description: '', zoneId: '', scheduledDate: '', scheduledTime: '', operatorId: '',
};

const fetchRoute = getRouteById(routeRepository);
const fetchZones = getAllZones(zoneRepository);
const saveRoute = createRoute(routeRepository);
const patchRoute = updateRoute(routeRepository);
const fetchStops = getRouteStops(routeStopRepository);
const addStop = addRouteStop(routeStopRepository);
const removeStop = deleteRouteStop(routeStopRepository);

type Step = 'form' | 'stops';

export function RouteFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = !!id;
  const navigate = useNavigate();

  const [form, setForm] = useState<FormState>(EMPTY);
  const [zones, setZones] = useState<Zone[]>([]);
  const [operators, setOperators] = useState<User[]>([]);
  const [stops, setStops] = useState<RouteStop[]>([]);
  const [createdRoute, setCreatedRoute] = useState<Route | null>(null);
  const [step, setStep] = useState<Step>(isEdit ? 'stops' : 'form');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const activeRouteId = isEdit ? id : createdRoute?.id;

  useEffect(() => {
    const load = async () => {
      try {
        const [zoneData, userRes] = await Promise.all([fetchZones(), axiosClient.get<User[]>('/users')]);
        setZones(zoneData);
        setOperators(userRes.data.filter((u) => u.role === 'operator'));
        if (isEdit) {
          const [route, stopsData] = await Promise.all([fetchRoute(id), fetchStops(id)]);
          setForm({
            name: route.name,
            description: route.description ?? '',
            zoneId: route.zoneId ?? '',
            scheduledDate: route.scheduledDate,
            scheduledTime: route.scheduledTime,
            operatorId: route.operatorId ?? '',
          });
          setStops(stopsData);
        }
      } catch {
        setError('No se pudo cargar la información.');
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [id, isEdit]);

  const set = (key: keyof FormState) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    const payload = {
      name: form.name,
      ...(form.description && { description: form.description }),
      ...(form.zoneId && { zoneId: form.zoneId }),
      scheduledDate: form.scheduledDate,
      scheduledTime: form.scheduledTime,
      ...(form.operatorId && { operatorId: form.operatorId }),
    };
    try {
      if (isEdit) {
        await patchRoute(id, payload);
        setStep('stops');
      } else {
        const route = await saveRoute(payload);
        setCreatedRoute(route);
        setStep('stops');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al guardar la ruta');
    } finally {
      setSaving(false);
    }
  };

  const handleAddStop = useCallback(async (lat: number, lng: number) => {
    if (!activeRouteId) return;
    const stop = await addStop(activeRouteId, { latitude: lat, longitude: lng });
    setStops((prev) => [...prev, stop]);
  }, [activeRouteId]);

  const handleDeleteStop = useCallback(async (stopId: string) => {
    if (!activeRouteId) return;
    await removeStop(activeRouteId, stopId);
    setStops((prev) => prev.filter((s) => s.id !== stopId));
  }, [activeRouteId]);

  if (loading) {
    return (
      <div className="route-form-page items-center justify-center">
        <div className="spinner-container">
          <div className="spinner" />
          <p>Cargando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="route-form-page">
      {/* Header */}
      <div className="route-form-header">
        <div className="header-left">
          <button onClick={() => navigate('/routes')} className="btn-back" aria-label="Volver">←</button>
          <div>
            <h1 className="form-title">{isEdit ? 'Editar Ruta' : 'Nueva Ruta'}</h1>
            <p className="form-subtitle">Define los datos generales y las paradas de recolección.</p>
          </div>
        </div>
        {!isEdit && (
          <div className="step-indicator">
            <span className={step === 'form' ? 'step-active' : ''}>1. Datos</span>
            <span className="step-divider">→</span>
            <span className={step === 'stops' ? 'step-active' : ''}>2. Paradas</span>
          </div>
        )}
      </div>

      <div className="route-form-main">
        <div className="route-form-card">
          {error && <div className="form-error-sm">{error}</div>}

          {/* Step 1: Form */}
          {step === 'form' && (
            <form onSubmit={handleSubmit} className="form-section">
              <div>
                <label className="form-label-sm">Nombre de la ruta <span className="text-red-500">*</span></label>
                <input type="text" value={form.name} onChange={set('name')} required
                  className="form-input-sm" placeholder="Ruta Norte — Zona 1" />
              </div>
              <div>
                <label className="form-label-sm">Descripción</label>
                <textarea value={form.description} onChange={set('description')} rows={2}
                  className="form-textarea-sm" />
              </div>
              <div>
                <label className="form-label-sm">Zona</label>
                <select value={form.zoneId} onChange={set('zoneId')} className="form-select-sm">
                  <option value="">-- Sin zona asignada --</option>
                  {zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="form-label-sm">Fecha programada <span className="text-red-500">*</span></label>
                  <input type="date" value={form.scheduledDate} onChange={set('scheduledDate')} required className="form-input-sm" />
                </div>
                <div>
                  <label className="form-label-sm">Hora programada <span className="text-red-500">*</span></label>
                  <input type="time" value={form.scheduledTime} onChange={set('scheduledTime')} required className="form-input-sm" />
                </div>
              </div>
              <div>
                <label className="form-label-sm">Operador asignado</label>
                <select value={form.operatorId} onChange={set('operatorId')} className="form-select-sm">
                  <option value="">-- Sin asignar --</option>
                  {operators.map((op) => <option key={op.id} value={op.id}>{op.name} ({op.email})</option>)}
                </select>
              </div>
              <div className="form-actions">
                <button type="button" onClick={() => navigate('/routes')} className="form-btn-secondary">Cancelar</button>
                <button type="submit" disabled={saving} className="form-btn-primary">
                  {saving ? 'Guardando...' : isEdit ? 'Guardar y continuar' : 'Crear ruta →'}
                </button>
              </div>
            </form>
          )}

          {/* Step 2: Stops */}
          {step === 'stops' && (
            <div className="space-y-6">
              {isEdit && (
                <form onSubmit={handleSubmit} className="space-y-4 pb-4 border-b border-gray-100">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="form-label-sm">Nombre *</label>
                      <input type="text" value={form.name} onChange={set('name')} required className="form-input-sm" />
                    </div>
                    <div>
                      <label className="form-label-sm">Zona</label>
                      <select value={form.zoneId} onChange={set('zoneId')} className="form-select-sm">
                        <option value="">-- Sin zona --</option>
                        {zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="form-label-sm">Fecha *</label>
                      <input type="date" value={form.scheduledDate} onChange={set('scheduledDate')} required className="form-input-sm" />
                    </div>
                    <div>
                      <label className="form-label-sm">Hora *</label>
                      <input type="time" value={form.scheduledTime} onChange={set('scheduledTime')} required className="form-input-sm" />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="form-label-sm">Operador</label>
                      <select value={form.operatorId} onChange={set('operatorId')} className="form-select-sm">
                        <option value="">-- Sin asignar --</option>
                        {operators.map((op) => <option key={op.id} value={op.id}>{op.name}</option>)}
                      </select>
                    </div>
                  </div>
                  <button type="submit" disabled={saving} className="form-btn-primary" style={{ flex: 'none', width: 'auto', padding: '0.5rem 1.5rem' }}>
                    {saving ? 'Guardando...' : 'Actualizar datos'}
                  </button>
                </form>
              )}

              <div>
                <h3 className="stops-title">Paradas de la ruta ({stops.length})</h3>
                <StopsMap stops={stops} editMode onAddStop={handleAddStop} onDeleteStop={handleDeleteStop} />
              </div>

              <div className="form-actions">
                {!isEdit && (
                  <button type="button" onClick={() => setStep('form')} className="form-btn-back">← Volver</button>
                )}
                <button type="button" onClick={() => navigate('/routes')} className="form-btn-primary">
                  {isEdit ? 'Finalizar edición' : 'Finalizar y volver al panel'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
