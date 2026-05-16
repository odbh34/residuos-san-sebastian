import { Route } from './route.entity';

export interface IRouteRepository {
  findAll(): Promise<Route[]>;
  findById(id: string): Promise<Route | null>;
  findByOperatorAndDate(operatorId: string, date: string): Promise<Route | null>;
  create(data: Partial<Route>): Promise<Route>;
  save(route: Route): Promise<Route>;
  delete(id: string): Promise<void>;
}

export const ROUTE_REPOSITORY = 'ROUTE_REPOSITORY';
