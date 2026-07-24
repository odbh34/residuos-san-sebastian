import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not } from 'typeorm';
import { Route } from '../domain/route.entity';
import type {
  IRouteRepository,
  RouteFilters,
} from '../domain/route.repository.interface';

@Injectable()
export class RouteRepository implements IRouteRepository {
  constructor(
    @InjectRepository(Route)
    private readonly repo: Repository<Route>,
  ) {}

  findAll(filters?: RouteFilters): Promise<Route[]> {
    const where: Partial<Route> = {};
    if (filters?.zoneId) where.zoneId = filters.zoneId;
    if (filters?.date) where.scheduledDate = filters.date;
    if (filters?.status) where.status = filters.status as Route['status'];
    return this.repo.find({
      where,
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

  findByOperatorAndDateAll(
    operatorId: string,
    date: string,
  ): Promise<Route[]> {
    return this.repo.find({
      where: { operatorId, scheduledDate: date },
      order: { scheduledTime: 'ASC' },
    });
  }

  findCompletedByOperator(
    operatorId: string,
    limit = 10,
  ): Promise<Route[]> {
    return this.repo.find({
      where: { operatorId, status: 'completed' as Route['status'] },
      order: { updatedAt: 'DESC' },
      take: limit,
    });
  }

  findUpcomingByOperator(
    operatorId: string,
    fromDate: string,
    toDate: string,
  ): Promise<Route[]> {
    return this.repo
      .createQueryBuilder('route')
      .where('route.operatorId = :operatorId', { operatorId })
      .andWhere('route.scheduledDate >= :fromDate', { fromDate })
      .andWhere('route.scheduledDate <= :toDate', { toDate })
      .orderBy('route.scheduledDate', 'ASC')
      .addOrderBy('route.scheduledTime', 'ASC')
      .getMany();
  }

  findConflicting(
    operatorId: string,
    scheduledDate: string,
    scheduledTime: string,
    excludeRouteId?: string,
  ): Promise<Route | null> {
    const where: Record<string, unknown> = {
      operatorId,
      scheduledDate,
      scheduledTime,
    };
    if (excludeRouteId) where.id = Not(excludeRouteId);
    return this.repo.findOne({ where });
  }

  findByZoneId(zoneId: string): Promise<Route[]> {
    return this.repo.find({ where: { zoneId } });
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
