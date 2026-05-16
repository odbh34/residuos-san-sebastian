import type { Route, CreateRouteDto, UpdateRouteDto } from '../../domain/route';

export interface IRouteRepository {
  findAll(): Promise<Route[]>;
  findById(id: string): Promise<Route>;
  create(dto: CreateRouteDto): Promise<Route>;
  update(id: string, dto: UpdateRouteDto): Promise<Route>;
  remove(id: string): Promise<void>;
}
