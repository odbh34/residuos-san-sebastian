import { useEffect, useState, useCallback, useMemo } from 'react';
import { zoneRepository } from '../../infrastructure/repositories';
import { getAllZones } from '../../application/use-cases/zone.use-cases';
import type { User, UserRole } from '../../domain/user';
import type { Zone } from '../../domain/zone';
import axiosClient from '../../infrastructure/http/axiosClient';

const ROLE_LABEL: Record<UserRole, string> = {
  admin: 'Administrador',
  operator: 'Operador',
  citizen: 'Ciudadano',
};

const ROLE_MOD: Record<UserRole, string> = {
  admin: 'badge-role--admin',
  operator: 'badge-role--operator',
  citizen: 'badge-role--citizen',
};

const fetchZones = getAllZones(zoneRepository);

export function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');

  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  const [addForm, setAddForm] = useState({ name: '', email: '', password: '', role: 'operator' as UserRole, zone: '' });
  const [editForm, setEditForm] = useState({ role: 'operator' as UserRole, zone: '' });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [usersRes, zonesData] = await Promise.all([
        axiosClient.get<User[]>('/users'),
        fetchZones(),
      ]);
      setUsers(usersRes.data);
      setZones(zonesData);
    } catch (err) {
      console.error('Error al cargar datos:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadData();
  }, [loadData]);

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesRole = roleFilter === 'all' || user.role === roleFilter;
      return matchesSearch && matchesRole;
    });
  }, [users, searchTerm, roleFilter]);

  const getZoneName = (zoneId: string | null) =>
    zoneId ? (zones.find((z) => z.id === zoneId)?.name ?? zoneId) : 'Sin zona';

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    if (addForm.password.length < 6) {
      setFormError('La contraseña debe tener al menos 6 caracteres');
      setSubmitting(false);
      return;
    }
    try {
      await axiosClient.post('/auth/register', {
        name: addForm.name,
        email: addForm.email,
        password: addForm.password,
        role: addForm.role,
        ...(addForm.role === 'operator' && addForm.zone ? { zone: addForm.zone } : {}),
      });
      setAddForm({ name: '', email: '', password: '', role: 'operator', zone: '' });
      setShowAddModal(false);
      void loadData();
    } catch (err) {
      const axiosError = err as { response?: { data?: { message?: string } } };
      setFormError(axiosError.response?.data?.message ?? 'Error al registrar el usuario');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (user: User) => {
    setSelectedUser(user);
    setEditForm({ role: user.role, zone: user.zone ?? '' });
    setFormError('');
    setShowEditModal(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    setFormError('');
    setSubmitting(true);
    try {
      if (selectedUser.role !== editForm.role) {
        await axiosClient.patch(`/users/${selectedUser.id}/role`, { role: editForm.role });
      }
      if (editForm.role === 'operator' && editForm.zone) {
        await axiosClient.patch(`/users/${selectedUser.id}/zone`, { zone: editForm.zone });
      }
      setShowEditModal(false);
      setSelectedUser(null);
      void loadData();
    } catch (err) {
      const axiosError = err as { response?: { data?: { message?: string } } };
      setFormError(axiosError.response?.data?.message ?? 'Error al actualizar el usuario');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteUser = async (id: string, name: string) => {
    if (!confirm(`¿Eliminar al usuario "${name}"? Esta acción no se puede deshacer.`)) return;
    try {
      await axiosClient.delete(`/users/${id}`);
      setUsers((prev) => prev.filter((u) => u.id !== id));
    } catch {
      alert('Error al eliminar el usuario. Inténtalo de nuevo.');
    }
  };

  return (
    <div className="users-page">
      {/* Header */}
      <div className="users-header">
        <div>
          <h1>Gestión de Usuarios</h1>
          <p>Administra los usuarios del sistema: otorga roles y asigna zonas de trabajo a los operarios.</p>
        </div>
        <div>
          <button onClick={() => setShowAddModal(true)} className="btn-primary">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
              <path d="M6.25 6.375a4.125 4.125 0 118.25 0 4.125 4.125 0 01-8.25 0zM14 12.75a.75.75 0 11-1.5 0 .75.75 0 011.5 0zM18.75 6.75a.75.75 0 100-1.5.75.75 0 000 1.5zM18.75 12a.75.75 0 100-1.5.75.75 0 000 1.5zM18.75 17.25a.75.75 0 100-1.5.75.75 0 000 1.5zM3 19.125a7.125 7.125 0 0114.25 0v.003l-.001.119a.75.75 0 01-.363.63 13.067 13.067 0 01-6.761 1.873c-2.472 0-4.786-.684-6.76-1.873a.75.75 0 01-.364-.63l-.001-.122z" />
            </svg>
            Nuevo usuario
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="users-content">
        {/* Filters */}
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
                placeholder="Buscar por nombre o correo..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="form-input"
              />
            </div>
            <div className="filter-select-wrap">
              <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="form-select">
                <option value="all">Todos los roles</option>
                <option value="admin">Administradores</option>
                <option value="operator">Operadores</option>
                <option value="citizen">Ciudadanos</option>
              </select>
            </div>
          </div>
          <div className="filters-count">Mostrando {filteredUsers.length} de {users.length} usuarios</div>
        </div>

        {/* Table */}
        {loading ? (
          <div className="card">
            <div className="spinner-container">
              <div className="spinner" />
              <p>Cargando usuarios...</p>
            </div>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="card mx-auto mt-6 max-w-xl">
            <div className="empty-state">
              <div className="empty-icon">👥</div>
              <h3>No se encontraron usuarios</h3>
              <p>Intenta cambiar los términos de búsqueda o el filtro de rol.</p>
            </div>
          </div>
        ) : (
          <div className="data-table-wrapper">
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="table-head-cell">Usuario</th>
                    <th className="table-head-cell">Correo Electrónico</th>
                    <th className="table-head-cell">Rol</th>
                    <th className="table-head-cell">Zona de Trabajo</th>
                    <th className="table-head-cell text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((userItem) => (
                    <tr key={userItem.id} className="table-row">
                      <td className="table-cell">
                        <div className="user-avatar-cell">
                          <div className="avatar-initial">{userItem.name.charAt(0)}</div>
                          <div className="user-full-name">{userItem.name}</div>
                        </div>
                      </td>
                      <td className="table-cell text-gray-600 font-semibold">{userItem.email}</td>
                      <td className="table-cell">
                        <span className={`badge-role ${ROLE_MOD[userItem.role]}`}>{ROLE_LABEL[userItem.role]}</span>
                      </td>
                      <td className="table-cell">
                        {userItem.role === 'operator' ? (
                          <span className="zone-pill">📍 {getZoneName(userItem.zone)}</span>
                        ) : (
                          <span className="text-gray-400 text-xs font-semibold">—</span>
                        )}
                      </td>
                      <td className="table-cell-right">
                        <div className="table-actions">
                          <button onClick={() => openEditModal(userItem)} className="btn-ghost btn-ghost--edit">
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                              <path d="M21.731 2.269a2.625 2.625 0 00-3.712 0l-1.157 1.157 3.712 3.712 1.157-1.157a2.625 2.625 0 000-3.712zM19.513 8.199l-3.712-3.712-12.15 12.15a5.25 5.25 0 00-1.32 2.214l-.8 2.685a.75.75 0 00.933.933l2.685-.8a5.25 5.25 0 002.214-1.32L19.513 8.2z" />
                            </svg>
                            Editar
                          </button>
                          <button onClick={() => void handleDeleteUser(userItem.id, userItem.name)} className="btn-ghost btn-ghost--delete">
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

      {/* Add User Modal */}
      {showAddModal && (
        <div className="modal-overlay">
          <div className="modal-box">
            <div className="modal-header">
              <div>
                <h2 className="modal-title">Crear Nuevo Usuario</h2>
                <p className="modal-subtitle">Registra un nuevo integrante en el sistema.</p>
              </div>
              <button onClick={() => setShowAddModal(false)} className="modal-close">&times;</button>
            </div>
            <form onSubmit={handleAddSubmit} className="modal-body">
              {formError && <div className="form-error"><span>⚠️</span> {formError}</div>}
              <div>
                <label className="form-label">Nombre Completo *</label>
                <input type="text" required placeholder="Ej. Juan Pérez Quispe" value={addForm.name}
                  onChange={(e) => setAddForm({ ...addForm, name: e.target.value })} className="form-input" />
              </div>
              <div>
                <label className="form-label">Correo Electrónico *</label>
                <input type="email" required placeholder="ejemplo@sansebastian.gob.pe" value={addForm.email}
                  onChange={(e) => setAddForm({ ...addForm, email: e.target.value })} className="form-input" />
              </div>
              <div>
                <label className="form-label">Contraseña (Mín. 6 caracteres) *</label>
                <input type="password" required placeholder="Definir contraseña" value={addForm.password}
                  onChange={(e) => setAddForm({ ...addForm, password: e.target.value })} className="form-input" />
              </div>
              <div className="grid grid-cols-2 gap-5">
                <div>
                  <label className="form-label">Rol *</label>
                  <select value={addForm.role} onChange={(e) => setAddForm({ ...addForm, role: e.target.value as UserRole })} className="form-select">
                    <option value="operator">Operador</option>
                    <option value="admin">Administrador</option>
                    <option value="citizen">Ciudadano</option>
                  </select>
                </div>
                {addForm.role === 'operator' && (
                  <div>
                    <label className="form-label">Zona de Trabajo</label>
                    <select value={addForm.zone} onChange={(e) => setAddForm({ ...addForm, zone: e.target.value })} className="form-select">
                      <option value="">Selecciona zona...</option>
                      {zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
                    </select>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowAddModal(false)}
                  className="flex-1 border border-gray-200 hover:bg-gray-50 text-gray-600 font-bold py-3 rounded-xl transition-all text-sm cursor-pointer">
                  Cancelar
                </button>
                <button type="submit" disabled={submitting} className="btn-primary flex-1 justify-center py-3">
                  {submitting ? 'Creando...' : 'Crear Usuario'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {showEditModal && selectedUser && (
        <div className="modal-overlay">
          <div className="modal-box">
            <div className="modal-header">
              <div>
                <h2 className="modal-title">Editar Asignaciones</h2>
                <p className="modal-subtitle">{selectedUser.name}</p>
              </div>
              <button onClick={() => { setShowEditModal(false); setSelectedUser(null); }} className="modal-close">&times;</button>
            </div>
            <form onSubmit={handleEditSubmit} className="modal-body">
              {formError && <div className="form-error"><span>⚠️</span> {formError}</div>}
              <div>
                <label className="form-label">Rol de Usuario</label>
                <select value={editForm.role} onChange={(e) => setEditForm({ ...editForm, role: e.target.value as UserRole })} className="form-select">
                  <option value="operator">Operador</option>
                  <option value="admin">Administrador</option>
                  <option value="citizen">Ciudadano</option>
                </select>
              </div>
              {editForm.role === 'operator' && (
                <div>
                  <label className="form-label">Zona de Trabajo</label>
                  <select value={editForm.zone} onChange={(e) => setEditForm({ ...editForm, zone: e.target.value })} className="form-select">
                    <option value="">Selecciona zona...</option>
                    {zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
                  </select>
                </div>
              )}
              <div className="modal-footer">
                <button type="button" onClick={() => { setShowEditModal(false); setSelectedUser(null); }}
                  className="flex-1 border border-gray-200 hover:bg-gray-50 text-gray-600 font-bold py-3 rounded-xl transition-all text-sm cursor-pointer">
                  Cancelar
                </button>
                <button type="submit" disabled={submitting} className="btn-primary flex-1 justify-center py-3">
                  {submitting ? 'Guardando...' : 'Guardar Cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
