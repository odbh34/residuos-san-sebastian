import type { IRouteStopRepository } from '../../application/ports/IRouteStopRepository';
import type { RouteStop, CreateRouteStopDto } from '../../domain/route-stop';
import axiosClient from '../http/axiosClient';

export class RouteStopApiRepository implements IRouteStopRepository {
  async findByRoute(routeId: string): Promise<RouteStop[]> {
    const { data } = await axiosClient.get<RouteStop[]>(`/routes/${routeId}/stops`);
    return data;
  }

  async add(routeId: string, dto: CreateRouteStopDto): Promise<RouteStop> {
    const { data } = await axiosClient.post<RouteStop>(`/routes/${routeId}/stops`, dto);
    return data;
  }

  async remove(routeId: string, stopId: string): Promise<void> {
    await axiosClient.delete(`/routes/${routeId}/stops/${stopId}`);
  }

  async reorder(routeId: string, order: string[]): Promise<RouteStop[]> {
    const { data } = await axiosClient.patch<RouteStop[]>(
      `/routes/${routeId}/stops/reorder`,
      { order },
    );
    return data;
  }
}
