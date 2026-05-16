import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { ROUTE_STOP_REPOSITORY } from '../domain/route-stop.repository.interface';
import type { IRouteStopRepository } from '../domain/route-stop.repository.interface';
import { RouteStop } from '../domain/route-stop.entity';
import { CreateRouteStopDto } from '../infrastructure/dto/create-route-stop.dto';
import { ReorderStopsDto } from '../infrastructure/dto/reorder-stops.dto';

@Injectable()
export class RouteStopsService {
  constructor(
    @Inject(ROUTE_STOP_REPOSITORY)
    private readonly stopRepository: IRouteStopRepository,
  ) {}

  findByRoute(routeId: string): Promise<RouteStop[]> {
    return this.stopRepository.findByRoute(routeId);
  }

  async addStop(routeId: string, dto: CreateRouteStopDto): Promise<RouteStop> {
    const count = await this.stopRepository.countByRoute(routeId);
    return this.stopRepository.create({
      routeId,
      order: count + 1,
      latitude: dto.latitude,
      longitude: dto.longitude,
      label: dto.label ?? null,
    });
  }

  async deleteStop(routeId: string, stopId: string): Promise<void> {
    const stop = await this.stopRepository.findById(stopId);
    if (!stop || stop.routeId !== routeId) {
      throw new NotFoundException('Parada no encontrada');
    }
    await this.stopRepository.delete(stopId);

    const remaining = await this.stopRepository.findByRoute(routeId);
    remaining.forEach((s, i) => {
      s.order = i + 1;
    });
    if (remaining.length > 0) {
      await this.stopRepository.saveMany(remaining);
    }
  }

  async reorder(routeId: string, dto: ReorderStopsDto): Promise<RouteStop[]> {
    const stops = await this.stopRepository.findByRoute(routeId);
    const stopMap = new Map(stops.map((s) => [s.id, s]));

    dto.order.forEach((id, i) => {
      const stop = stopMap.get(id);
      if (stop) stop.order = i + 1;
    });

    return this.stopRepository.saveMany(stops);
  }
}
