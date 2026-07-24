import { Route } from './route.entity';

export interface RouteFilters {
  zoneId?: string;
  date?: string;
  status?: string;
}

export interface IRouteRepository {
  findAll(filters?: RouteFilters): Promise<Route[]>;
  findById(id: string): Promise<Route | null>;
  findByOperatorAndDate(
    operatorId: string,
    date: string,
  ): Promise<Route | null>;
  findByOperatorAndDateAll(
    operatorId: string,
    date: string,
  ): Promise<Route[]>;
  findCompletedByOperator(
    operatorId: string,
    limit?: number,
  ): Promise<Route[]>;
  findUpcomingByOperator(
    operatorId: string,
    fromDate: string,
    toDate: string,
  ): Promise<Route[]>;
  findConflicting(
    operatorId: string,
    scheduledDate: string,
    scheduledTime: string,
    excludeRouteId?: string,
  ): Promise<Route | null>;
  findByZoneId(zoneId: string): Promise<Route[]>;
  create(data: Partial<Route>): Promise<Route>;
  save(route: Route): Promise<Route>;
  delete(id: string): Promise<void>;
}

export const ROUTE_REPOSITORY = 'ROUTE_REPOSITORY';
