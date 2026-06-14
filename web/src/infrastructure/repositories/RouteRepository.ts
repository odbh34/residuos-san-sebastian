import type {
  IRouteRepository,
  AssignmentHistoryEntry,
  RouteFilters,
} from '../../application/ports/IRouteRepository';
import type { Route, CreateRouteDto, UpdateRouteDto } from '../../domain/route';
import axiosClient from '../http/axiosClient';

export class RouteRepository implements IRouteRepository {
  async findAll(): Promise<Route[]> {
    const { data } = await axiosClient.get<Route[]>('/routes');
    return data;
  }

  async findAllFiltered(filters: RouteFilters): Promise<Route[]> {
    const params = new URLSearchParams();
    if (filters.zoneId) params.append('zoneId', filters.zoneId);
    if (filters.date) params.append('date', filters.date);
    if (filters.status) params.append('status', filters.status);
    const { data } = await axiosClient.get<Route[]>(`/routes?${params.toString()}`);
    return data;
  }

  async findById(id: string): Promise<Route> {
    const { data } = await axiosClient.get<Route>(`/routes/${id}`);
    return data;
  }

  async create(dto: CreateRouteDto): Promise<Route> {
    const { data } = await axiosClient.post<Route>('/routes', dto);
    return data;
  }

  async update(id: string, dto: UpdateRouteDto): Promise<Route> {
    const { data } = await axiosClient.patch<Route>(`/routes/${id}`, dto);
    return data;
  }

  async remove(id: string): Promise<void> {
    await axiosClient.delete(`/routes/${id}`);
  }

  async assignOperator(routeId: string, operatorId: string): Promise<Route> {
    const { data } = await axiosClient.patch<Route>(`/routes/${routeId}/assign`, { operatorId });
    return data;
  }

  async unassignOperator(routeId: string): Promise<Route> {
    const { data } = await axiosClient.patch<Route>(`/routes/${routeId}/unassign`);
    return data;
  }

  async getAssignmentHistory(routeId: string): Promise<AssignmentHistoryEntry[]> {
    const { data } = await axiosClient.get<AssignmentHistoryEntry[]>(`/routes/${routeId}/assignment-history`);
    return data;
  }
}
