import { useEffect, useState, useCallback, useMemo } from "react";
import {
  routeRepository,
  zoneRepository,
} from "../../infrastructure/repositories";
import {
  getAllRoutesFiltered,
  assignOperatorToRoute,
  unassignOperatorFromRoute,
} from "../../application/use-cases/route.use-cases";
import { getAllZones } from "../../application/use-cases/zone.use-cases";
import { AssignmentHistoryModal } from "../components/AssignmentHistoryModal";
import { useRouteSocket } from "../../infrastructure/hooks/useRouteSocket";
import type { Route } from "../../domain/route";
import type { Zone } from "../../domain/zone";
import type { User } from "../../domain/user";
import axiosClient from "../../infrastructure/http/axiosClient";

const fetchRoutesFiltered = getAllRoutesFiltered(routeRepository);
const fetchZones = getAllZones(zoneRepository);
const assignRoute = assignOperatorToRoute(routeRepository);
const unassignRoute = unassignOperatorFromRoute(routeRepository);

const STATUS_LABEL: Record<string, string> = {
  pending: "Pendiente",
  in_progress: "En progreso",
};

const STATUS_MOD: Record<string, string> = {
  pending: "badge--pending",
  in_progress: "badge--progress",
};

export function AssignmentsPage() {
  const [routes, setRoutes] = useState<Route[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [operators, setOperators] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  // Filtros
  const [zoneFilter, setZoneFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Estado del selector de operador por fila
  const [assigningId, setAssigningId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Modal de historial
  const [historyRoute, setHistoryRoute] = useState<{
    id: string;
    name: string;
  } | null>(null);

  // Error de conflicto
  const [conflictError, setConflictError] = useState<{
    routeId: string;
    message: string;
    details?: {
      routeName: string;
      scheduledDate: string;
      scheduledTime: string;
    };
  } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: { status?: string } = {};
      if (statusFilter !== "all") params.status = statusFilter;
      const [routeData, zoneData, userRes] = await Promise.all([
        fetchRoutesFiltered(params),
        fetchZones(),
        axiosClient.get<User[]>("/users"),
      ]);
      // Mostrar solo pendientes no vencidas y en progreso
      const now = new Date();
      setRoutes(
        routeData.filter(
          (r) =>
            r.status === "in_progress" ||
            (r.status === "pending" &&
              new Date(r.scheduledDate + "T" + r.scheduledTime) > now),
        ),
      );
      setZones(zoneData);
      setOperators(userRes.data.filter((u) => u.role === "operator"));
    } catch (err) {
      console.error("Error al cargar datos de asignaciones:", err);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  // Socket en tiempo real: refresca ante cambios en rutas
  useRouteSocket(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const getZoneName = (zoneId: string | null) =>
    zoneId
      ? (zones.find((z) => z.id === zoneId)?.name ?? "Zona desconocida")
      : "Sin zona";

  const getOperatorName = (operatorId: string | null) =>
    operatorId
      ? (operators.find((op) => op.id === operatorId)?.name ?? "Desconocido")
      : null;

  // Filtrar por zona, fecha y no mostrar pendientes vencidas
  const filteredRoutes = useMemo(() => {
    const now = new Date();
    return routes.filter((route) => {
      const matchesZone = zoneFilter === "all" || route.zoneId === zoneFilter;
      const matchesDate = !dateFilter || route.scheduledDate === dateFilter;
      const notExpired =
        route.status !== "pending" ||
        new Date(route.scheduledDate + "T" + route.scheduledTime) > now;
      return matchesZone && matchesDate && notExpired;
    });
  }, [routes, zoneFilter, dateFilter]);

  const handleAssign = async (routeId: string, operatorId: string) => {
    if (!operatorId) return;
    setAssigningId(routeId);
    setConflictError(null);
    try {
      const updated = await assignRoute(routeId, operatorId);
      setRoutes((prev) => prev.map((r) => (r.id === routeId ? updated : r)));
      setAssigningId(null);
      setSuccessMessage("Operador asignado correctamente");
      setTimeout(() => setSuccessMessage(null), 2500);
    } catch (err: unknown) {
      const axiosError = err as {
        response?: {
          status?: number;
          data?: {
            message: string;
            conflict?: {
              routeName: string;
              scheduledDate: string;
              scheduledTime: string;
            };
          };
        };
      };
      if (axiosError.response?.status === 409) {
        setConflictError({
          routeId,
          message: axiosError.response.data?.message ?? "Conflicto de horario",
          details: axiosError.response.data?.conflict,
        });
      } else {
        alert("Error al asignar operador. Inténtalo de nuevo.");
      }
      setAssigningId(null);
    }
  };

  const handleUnassign = async (routeId: string, routeName: string) => {
    if (
      !confirm(
        `¿Desasignar el operador de la ruta "${routeName}"? La ruta volverá a estado pendiente.`,
      )
    )
      return;
    try {
      const updated = await unassignRoute(routeId);
      setRoutes((prev) => prev.map((r) => (r.id === routeId ? updated : r)));
      setSuccessMessage("Operador desasignado correctamente");
      setTimeout(() => setSuccessMessage(null), 2500);
    } catch {
      alert("Error al desasignar operador. Inténtalo de nuevo.");
    }
  };

  return (
    <div className="assignments-page">
      {/* Header */}
      <div className="assignments-header">
        <div>
          <h1>Asignar Operadores</h1>
          <p>Asigna o desasigna operadores a las rutas de recolección.</p>
        </div>
      </div>

      {/* Content */}
      <div className="assignments-content">
        {/* Filters */}
        <div className="filters-bar">
          <div className="filters-inputs">
            <div className="filter-select-wrap">
              <select
                value={zoneFilter}
                onChange={(e) => setZoneFilter(e.target.value)}
                className="form-select"
              >
                <option value="all">Todas las zonas</option>
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name}
                  </option>
                ))}
              </select>
            </div>
            <div
              className="filter-select-wrap"
              style={{ width: "100%", maxWidth: "11rem" }}
            >
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="form-input"
              />
            </div>
            <div className="filter-select-wrap">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="form-select"
              >
                <option value="all">Todos los estados</option>
                <option value="pending">Pendientes</option>
                <option value="in_progress">En progreso</option>
              </select>
            </div>
          </div>
          <div className="filters-count">
            Mostrando {filteredRoutes.length} de {routes.length} rutas
          </div>
        </div>

        {/* Mensaje de éxito */}
        {successMessage && (
          <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold text-sm rounded-xl px-4 py-3 mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-emerald-600 flex-shrink-0">
              <path fillRule="evenodd" d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12zm13.36-1.814a.75.75 0 10-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 00-1.06 1.06l2.25 2.25a.75.75 0 001.14-.094l3.75-5.25z" clipRule="evenodd" />
            </svg>
            {successMessage}
          </div>
        )}

        {/* Table */}
        {loading ? (
          <div className="card">
            <div className="spinner-container">
              <div className="spinner" />
              <p>Cargando rutas...</p>
            </div>
          </div>
        ) : filteredRoutes.length === 0 ? (
          <div className="card mx-auto mt-6 max-w-xl">
            <div className="empty-state">
              <div className="empty-icon">🗺️</div>
              <h3>No se encontraron rutas</h3>
              <p>No hay rutas pendientes o en progreso para mostrar.</p>
            </div>
          </div>
        ) : (
          <div className="data-table-wrapper">
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="table-head-cell">Ruta</th>
                    <th className="table-head-cell">Zona</th>
                    <th className="table-head-cell">Fecha / Hora</th>
                    <th className="table-head-cell">Estado</th>
                    <th className="table-head-cell">Operador</th>
                    <th className="table-head-cell text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRoutes.map((route) => {
                    const currentOperator = getOperatorName(route.operatorId);
                    const isAssigning = assigningId === route.id;

                    return (
                      <tr key={route.id} className="table-row">
                        <td className="table-cell">
                          <div className="font-bold text-gray-800 text-base">
                            {route.name}
                          </div>
                          {route.description && (
                            <div
                              className="text-xs text-gray-500 mt-1 truncate max-w-xs"
                              title={route.description}
                            >
                              {route.description}
                            </div>
                          )}
                        </td>
                        <td className="table-cell">
                          <span className="zone-pill">
                            {getZoneName(route.zoneId)}
                          </span>
                        </td>
                        <td className="table-cell text-gray-600 font-medium">
                          <div className="flex items-center gap-2 text-sm">
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              viewBox="0 0 24 24"
                              fill="currentColor"
                              className="w-4 h-4 text-gray-400"
                            >
                              <path
                                fillRule="evenodd"
                                d="M6.75 2.25A.75.75 0 017.5 3v1.5h9V3A.75.75 0 0118 3v1.5h.75a3 3 0 013 3v11.25a3 3 0 01-3 3H5.25a3 3 0 01-3-3V7.5a3 3 0 013-3H6V3a.75.75 0 01.75-.75zm13.5 9H3.75v7.25c0 .828.672 1.5 1.5 1.5h13.5c.828 0 1.5-.672 1.5-1.5V11.25z"
                                clipRule="evenodd"
                              />
                            </svg>
                            <span className="font-semibold">
                              {route.scheduledDate}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-gray-500 mt-1.5">
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              viewBox="0 0 24 24"
                              fill="currentColor"
                              className="w-3.5 h-3.5 text-gray-400"
                            >
                              <path
                                fillRule="evenodd"
                                d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25zM12.75 6a.75.75 0 00-1.5 0v6c0 .414.336.75.75.75h4.5a.75.75 0 000-1.5h-3.75V6z"
                                clipRule="evenodd"
                              />
                            </svg>
                            <span>{route.scheduledTime}</span>
                          </div>
                        </td>
                        <td className="table-cell">
                          <span className={`badge ${STATUS_MOD[route.status]}`}>
                            <span className="badge-dot" />
                            {STATUS_LABEL[route.status]}
                          </span>
                        </td>
                        <td className="table-cell">
                          {currentOperator ? (
                            <span className="font-bold text-gray-700">
                              {currentOperator}
                            </span>
                          ) : (
                            <span className="text-gray-400 text-sm font-medium">
                              Sin asignar
                            </span>
                          )}
                        </td>
                        <td className="table-cell-right">
                          <div className="table-actions">
                            {route.status === "pending" && (
                              <>
                                {route.operatorId ? (
                                  <button
                                    onClick={() =>
                                      handleUnassign(route.id, route.name)
                                    }
                                    className="unassign-btn"
                                    title="Desasignar operador"
                                  >
                                    <svg
                                      xmlns="http://www.w3.org/2000/svg"
                                      viewBox="0 0 24 24"
                                      fill="currentColor"
                                      className="w-3.5 h-3.5"
                                    >
                                      <path d="M4.5 6.375a4.125 4.125 0 118.25 0 4.125 4.125 0 01-8.25 0zM14.25 8.625a3.375 3.375 0 116.75 0 3.375 3.375 0 01-6.75 0zM1.5 19.125a7.125 7.125 0 0114.25 0v.003l-.001.119a.75.75 0 01-.363.63 13.067 13.067 0 01-6.761 1.873c-2.472 0-4.786-.684-6.76-1.873a.75.75 0 01-.364-.63l-.001-.122zM17.25 19.128l-.001.144a2.25 2.25 0 01-.233.96 10.088 10.088 0 005.06-1.01.75.75 0 00.42-.643 4.875 4.875 0 00-6.957-4.611 8.586 8.586 0 011.71 5.157v.003z" />
                                    </svg>
                                    Desasignar
                                  </button>
                                ) : (
                                  <div className="operator-select-inline">
                                    <select
                                      value=""
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        if (val) {
                                          void handleAssign(route.id, val);
                                        }
                                      }}
                                      className={`form-select text-sm py-1 min-w-[9rem] ${isAssigning ? "assign-btn-loading" : ""}`}
                                      disabled={isAssigning}
                                    >
                                      <option value="">Asignar...</option>
                                      {operators.map((op) => (
                                        <option key={op.id} value={op.id}>
                                          {op.name}
                                        </option>
                                      ))}
                                    </select>
                                    {isAssigning && (
                                      <div className="spinner w-4 h-4" />
                                    )}
                                  </div>
                                )}
                              </>
                            )}
                            <button
                              onClick={() =>
                                setHistoryRoute({
                                  id: route.id,
                                  name: route.name,
                                })
                              }
                              className="history-btn"
                              title="Ver historial de asignaciones"
                            >
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                viewBox="0 0 24 24"
                                fill="currentColor"
                                className="w-3.5 h-3.5"
                              >
                                <path
                                  fillRule="evenodd"
                                  d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25zM12.75 6a.75.75 0 00-1.5 0v6c0 .414.336.75.75.75h4.5a.75.75 0 000-1.5h-3.75V6z"
                                  clipRule="evenodd"
                                />
                              </svg>
                              Historial
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Modal de conflicto */}
      {conflictError && (
        <div className="modal-overlay" onClick={() => setConflictError(null)}>
          <div
            className="modal-box conflict-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h2 className="modal-title">Conflicto de horario</h2>
                <p className="modal-subtitle">No se pudo asignar el operador</p>
              </div>
              <button
                onClick={() => setConflictError(null)}
                className="modal-close"
              >
                &times;
              </button>
            </div>
            <div className="modal-body">
              <div className="conflict-details">
                <p>{conflictError.message}</p>
                {conflictError.details && (
                  <div className="conflict-item">
                    El operador ya tiene asignada la ruta{" "}
                    <strong>{conflictError.details.routeName}</strong> el{" "}
                    {conflictError.details.scheduledDate} a las{" "}
                    {conflictError.details.scheduledTime}.
                  </div>
                )}
              </div>
            </div>
            <div className="modal-footer">
              <button
                onClick={() => setConflictError(null)}
                className="btn-primary flex-1 justify-center py-3"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de historial */}
      {historyRoute && (
        <AssignmentHistoryModal
          routeId={historyRoute.id}
          routeName={historyRoute.name}
          onClose={() => setHistoryRoute(null)}
        />
      )}
    </div>
  );
}
