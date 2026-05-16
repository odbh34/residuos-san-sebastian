import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../api/axios';
import type { Route, ApiUser } from '../types';
import type { AxiosError } from 'axios';

interface FormState {
  name: string;
  description: string;
  zonesInput: string;
  scheduledDate: string;
  scheduledTime: string;
  operatorId: string;
}

const EMPTY_FORM: FormState = {
  name: '',
  description: '',
  zonesInput: '',
  scheduledDate: '',
  scheduledTime: '',
  operatorId: '',
};

export function RouteFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = !!id;
  const navigate = useNavigate();

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [operators, setOperators] = useState<ApiUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const usersRes = await api.get<ApiUser[]>('/users');
        setOperators(usersRes.data.filter((u) => u.role === 'operator'));

        if (isEdit) {
          const routeRes = await api.get<Route>(`/routes/${id}`);
          const r = routeRes.data;
          setForm({
            name: r.name,
            description: r.description ?? '',
            zonesInput: r.zones.join(', '),
            scheduledDate: r.scheduledDate,
            scheduledTime: r.scheduledTime,
            operatorId: r.operatorId ?? '',
          });
        }
      } catch {
        setError('No se pudo cargar la información.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, isEdit]);

  const set =
    (key: keyof FormState) =>
    (
      e: React.ChangeEvent<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >,
    ) => {
      setForm((prev) => ({ ...prev, [key]: e.target.value }));
    };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    const zones = form.zonesInput
      .split(',')
      .map((z) => z.trim())
      .filter(Boolean);

    if (zones.length === 0) {
      setError('Debes ingresar al menos una zona.');
      setSaving(false);
      return;
    }

    const payload = {
      name: form.name,
      ...(form.description && { description: form.description }),
      zones,
      scheduledDate: form.scheduledDate,
      scheduledTime: form.scheduledTime,
      ...(form.operatorId && { operatorId: form.operatorId }),
    };

    try {
      if (isEdit) {
        await api.patch(`/routes/${id}`, payload);
      } else {
        await api.post('/routes', payload);
      }
      navigate('/dashboard');
    } catch (err: unknown) {
      const axiosErr = err as AxiosError<{ message: string | string[] }>;
      const msg = axiosErr.response?.data?.message ?? 'Error al guardar la ruta';
      setError(Array.isArray(msg) ? msg.join(', ') : msg);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-400">
        Cargando...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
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
            <h1 className="text-lg font-bold">
              {isEdit ? 'Editar ruta' : 'Nueva ruta'}
            </h1>
            <p className="text-green-300 text-xs">Panel administrativo</p>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
        <div className="bg-white rounded-xl shadow p-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Nombre */}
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
                placeholder="Ruta Norte — Zona 1 y 2"
              />
            </div>

            {/* Descripción */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Descripción
              </label>
              <textarea
                value={form.description}
                onChange={set('description')}
                rows={2}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
                placeholder="Descripción opcional de la ruta"
              />
            </div>

            {/* Zonas */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Zonas <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={form.zonesInput}
                onChange={set('zonesInput')}
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                placeholder="Z01, Z02, Z03"
              />
              <p className="text-xs text-gray-400 mt-1">
                Códigos de zona separados por coma
              </p>
            </div>

            {/* Fecha y Hora */}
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

            {/* Operador */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Operador asignado
              </label>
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
              {operators.length === 0 && (
                <p className="text-xs text-amber-600 mt-1">
                  No hay operadores registrados. Usa POST /auth/register con
                  role: "operator" para crear uno.
                </p>
              )}
            </div>

            {/* Botones */}
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="flex-1 border border-gray-300 hover:bg-gray-50 text-gray-700 font-medium py-2.5 px-4 rounded-lg transition-colors text-sm"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 bg-green-700 hover:bg-green-800 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-2.5 px-4 rounded-lg transition-colors text-sm"
              >
                {saving
                  ? 'Guardando...'
                  : isEdit
                    ? 'Actualizar ruta'
                    : 'Crear ruta'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
