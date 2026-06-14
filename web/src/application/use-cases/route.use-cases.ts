import type { IRouteRepository } from '../ports/IRouteRepository';
import type { CreateRouteDto, UpdateRouteDto } from '../../domain/route';

export const getAllRoutes = (repo: IRouteRepository) => () =>
  repo.findAll();

export const getRouteById = (repo: IRouteRepository) => (id: string) =>
  repo.findById(id);

export const createRoute = (repo: IRouteRepository) => (dto: CreateRouteDto) =>
  repo.create(dto);

export const updateRoute =
  (repo: IRouteRepository) => (id: string, dto: UpdateRouteDto) =>
    repo.update(id, dto);

export const deleteRoute = (repo: IRouteRepository) => (id: string) =>
  repo.remove(id);

export const getAllRoutesFiltered =
  (repo: IRouteRepository) => (filters: { zoneId?: string; date?: string; status?: string }) =>
    repo.findAllFiltered(filters);

export const assignOperatorToRoute =
  (repo: IRouteRepository) => (routeId: string, operatorId: string) =>
    repo.assignOperator(routeId, operatorId);

export const unassignOperatorFromRoute =
  (repo: IRouteRepository) => (routeId: string) =>
    repo.unassignOperator(routeId);

export const getAssignmentHistoryForRoute =
  (repo: IRouteRepository) => (routeId: string) =>
    repo.getAssignmentHistory(routeId);
