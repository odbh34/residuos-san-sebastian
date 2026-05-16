import { RouteStop } from './route-stop.entity';

export interface IRouteStopRepository {
  findByRoute(routeId: string): Promise<RouteStop[]>;
  findById(id: string): Promise<RouteStop | null>;
  countByRoute(routeId: string): Promise<number>;
  create(data: Partial<RouteStop>): Promise<RouteStop>;
  saveMany(stops: RouteStop[]): Promise<RouteStop[]>;
  delete(id: string): Promise<void>;
}

export const ROUTE_STOP_REPOSITORY = 'ROUTE_STOP_REPOSITORY';
