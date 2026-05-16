import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RouteStop } from '../domain/route-stop.entity';
import { IRouteStopRepository } from '../domain/route-stop.repository.interface';

@Injectable()
export class RouteStopRepository implements IRouteStopRepository {
  constructor(
    @InjectRepository(RouteStop)
    private readonly repo: Repository<RouteStop>,
  ) {}

  findByRoute(routeId: string): Promise<RouteStop[]> {
    return this.repo.find({ where: { routeId }, order: { order: 'ASC' } });
  }

  findById(id: string): Promise<RouteStop | null> {
    return this.repo.findOne({ where: { id } });
  }

  countByRoute(routeId: string): Promise<number> {
    return this.repo.count({ where: { routeId } });
  }

  async create(data: Partial<RouteStop>): Promise<RouteStop> {
    const stop = this.repo.create(data);
    return this.repo.save(stop);
  }

  saveMany(stops: RouteStop[]): Promise<RouteStop[]> {
    return this.repo.save(stops);
  }

  async delete(id: string): Promise<void> {
    await this.repo.delete(id);
  }
}
