import type { Route, CreateRouteDto, UpdateRouteDto } from '../../domain/route';

export interface RouteFilters {
  zoneId?: string;
  date?: string;
  status?: string;
}

export interface AssignmentHistoryEntry {
  id: string;
  operatorId: string;
  operatorName: string;
  type: 'route_assigned' | 'route_unassigned';
  date: string;
}

export interface IRouteRepository {
  findAll(): Promise<Route[]>;
  findAllFiltered(filters: RouteFilters): Promise<Route[]>;
  findById(id: string): Promise<Route>;
  create(dto: CreateRouteDto): Promise<Route>;
  update(id: string, dto: UpdateRouteDto): Promise<Route>;
  remove(id: string): Promise<void>;
  assignOperator(routeId: string, operatorId: string): Promise<Route>;
  unassignOperator(routeId: string): Promise<Route>;
  getAssignmentHistory(routeId: string): Promise<AssignmentHistoryEntry[]>;
}
