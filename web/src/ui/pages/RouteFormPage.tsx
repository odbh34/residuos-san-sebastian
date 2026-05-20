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
        const [zoneData, userRes] = await Promise.all([
          fetchZones(),
          axiosClient.get<User[]>('/users'),
        ]);
        setZones(zoneData);
        setOperators(userRes.data.filter((u) => u.role === 'operator'));

        if (isEdit) {
          const [route, stopsData] = await Promise.all([
            fetchRoute(id),
            fetchStops(id),
          ]);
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
      <div className="min-h-screen flex items-center justify-center text-gray-400">
        Cargando...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-green-800 text-white px-6 py-4 shadow-md">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <button
            onClick={() => navigate('/dashboard')}
            className="text-green-300 hover:text-white text-xl leading-none px-1"
            aria-label="Volver"
          >
            ←
          </button>
          <div>
            <h1 className="text-lg font-bold">{isEdit ? 'Editar ruta' : 'Nueva ruta'}</h1>
            <p className="text-green-300 text-xs">Panel administrativo</p>
          </div>
          {/* Step indicator for new route */}
          {!isEdit && (
            <div className="ml-auto flex items-center gap-2 text-xs text-green-300">
              <span className={step === 'form' ? 'text-white font-semibold' : ''}>1. Datos</span>
              <span>→</span>
              <span className={step === 'stops' ? 'text-white font-semibold' : ''}>2. Paradas</span>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
        <div className="bg-white rounded-xl shadow p-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6 text-sm">
              {error}
            </div>
          )}

          {/* STEP 1: Form */}
          {step === 'form' && (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nombre de la ruta <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={set('name')}
                  required
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  placeholder="Ruta Norte — Zona 1"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
                <textarea
                  value={form.description}
                  onChange={set('description')}
                  rows={2}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Zona</label>
                <select
                  value={form.zoneId}
                  onChange={set('zoneId')}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 bg-white"
                >
                  <option value="">-- Sin zona asignada --</option>
                  {zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name} {/*— {z.collectionDays} {z.collectionTime} */}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Fecha programada <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={form.scheduledDate}
                    onChange={set('scheduledDate')}
                    required
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Hora programada <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="time"
                    value={form.scheduledTime}
                    onChange={set('scheduledTime')}
                    required
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Operador asignado</label>
                <select
                  value={form.operatorId}
                  onChange={set('operatorId')}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 bg-white"
                >
                  <option value="">-- Sin asignar --</option>
                  {operators.map((op) => (
                    <option key={op.id} value={op.id}>
                      {op.name} ({op.email})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  className="flex-1 border border-gray-300 hover:bg-gray-50 text-gray-700 font-medium py-2.5 rounded-lg transition-colors text-sm"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 bg-green-700 hover:bg-green-800 disabled:opacity-50 text-white font-semibold py-2.5 rounded-lg transition-colors text-sm"
                >
                  {saving ? 'Guardando...' : isEdit ? 'Guardar y continuar' : 'Crear ruta →'}
                </button>
              </div>
            </form>
          )}

          {/* STEP 2 (edit) or combined form+stops (edit mode) */}
          {step === 'stops' && (
            <div className="space-y-6">
              {/* In edit mode, show form above map */}
              {isEdit && (
                <form onSubmit={handleSubmit} className="space-y-4 pb-4 border-b border-gray-100">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Nombre *</label>
                      <input
                        type="text"
                        value={form.name}
                        onChange={set('name')}
                        required
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Zona</label>
                      <select
                        value={form.zoneId}
                        onChange={set('zoneId')}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 bg-white"
                      >
                        <option value="">-- Sin zona --</option>
                        {zones.map((z) => (
                          <option key={z.id} value={z.id}>{z.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Fecha *</label>
                      <input
                        type="date"
                        value={form.scheduledDate}
                        onChange={set('scheduledDate')}
                        required
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Hora *</label>
                      <input
                        type="time"
                        value={form.scheduledTime}
                        onChange={set('scheduledTime')}
                        required
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Operador</label>
                      <select
                        value={form.operatorId}
                        onChange={set('operatorId')}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 bg-white"
                      >
                        <option value="">-- Sin asignar --</option>
                        {operators.map((op) => (
                          <option key={op.id} value={op.id}>{op.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={saving}
                    className="bg-green-700 hover:bg-green-800 disabled:opacity-50 text-white font-semibold py-2 px-6 rounded-lg transition-colors text-sm"
                  >
                    {saving ? 'Guardando...' : 'Actualizar datos'}
                  </button>
                </form>
              )}

              {/* Map for stops */}
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-3">
                  Paradas de la ruta ({stops.length})
                </h3>
                <StopsMap
                  stops={stops}
                  editMode
                  onAddStop={handleAddStop}
                  onDeleteStop={handleDeleteStop}
                />
              </div>

              <div className="flex gap-3 pt-2">
                {!isEdit && (
                  <button
                    type="button"
                    onClick={() => setStep('form')}
                    className="border border-gray-300 hover:bg-gray-50 text-gray-700 font-medium py-2.5 px-4 rounded-lg transition-colors text-sm"
                  >
                    ← Volver
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  className="flex-1 bg-green-700 hover:bg-green-800 text-white font-semibold py-2.5 rounded-lg transition-colors text-sm"
                >
                  {isEdit ? 'Finalizar edición' : 'Finalizar y volver al panel'}
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
