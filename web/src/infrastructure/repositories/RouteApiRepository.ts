import type { IRouteRepository } from '../../application/ports/IRouteRepository';
import type { Route, CreateRouteDto, UpdateRouteDto } from '../../domain/route';
import axiosClient from '../http/axiosClient';

export class RouteApiRepository implements IRouteRepository {
  async findAll(): Promise<Route[]> {
    const { data } = await axiosClient.get<Route[]>('/routes');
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
}
