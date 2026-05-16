import type { IRouteStopRepository } from '../ports/IRouteStopRepository';
import type { CreateRouteStopDto } from '../../domain/route-stop';

export const getRouteStops = (repo: IRouteStopRepository) => (routeId: string) =>
  repo.findByRoute(routeId);

export const addRouteStop =
  (repo: IRouteStopRepository) =>
  (routeId: string, dto: CreateRouteStopDto) =>
    repo.add(routeId, dto);

export const deleteRouteStop =
  (repo: IRouteStopRepository) => (routeId: string, stopId: string) =>
    repo.remove(routeId, stopId);

export const reorderRouteStops =
  (repo: IRouteStopRepository) => (routeId: string, order: string[]) =>
    repo.reorder(routeId, order);
