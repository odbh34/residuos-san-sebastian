import type { RouteStop, CreateRouteStopDto } from '../../domain/route-stop';

export interface IRouteStopRepository {
  findByRoute(routeId: string): Promise<RouteStop[]>;
  add(routeId: string, dto: CreateRouteStopDto): Promise<RouteStop>;
  remove(routeId: string, stopId: string): Promise<void>;
  reorder(routeId: string, order: string[]): Promise<RouteStop[]>;
}
