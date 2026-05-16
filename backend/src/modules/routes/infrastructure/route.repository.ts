import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Route } from '../domain/route.entity';
import { IRouteRepository } from '../domain/route.repository.interface';

@Injectable()
export class RouteRepository implements IRouteRepository {
  constructor(
    @InjectRepository(Route)
    private readonly repo: Repository<Route>,
  ) {}

  findAll(): Promise<Route[]> {
    return this.repo.find({
      order: { scheduledDate: 'DESC', scheduledTime: 'ASC' },
    });
  }

  findById(id: string): Promise<Route | null> {
    return this.repo.findOne({ where: { id } });
  }

  findByOperatorAndDate(
    operatorId: string,
    date: string,
  ): Promise<Route | null> {
    return this.repo.findOne({ where: { operatorId, scheduledDate: date } });
  }

  async create(data: Partial<Route>): Promise<Route> {
    const route = this.repo.create(data);
    return this.repo.save(route);
  }

  save(route: Route): Promise<Route> {
    return this.repo.save(route);
  }

  async delete(id: string): Promise<void> {
    await this.repo.delete(id);
  }
}
