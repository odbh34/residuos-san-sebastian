import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ROUTE_REPOSITORY } from '../domain/route.repository.interface';
import type { IRouteRepository } from '../domain/route.repository.interface';
import { Route, RouteStatus } from '../domain/route.entity';
import { CreateRouteDto } from '../infrastructure/dto/create-route.dto';
import { UpdateRouteDto } from '../infrastructure/dto/update-route.dto';

@Injectable()
export class RoutesService {
  constructor(
    @Inject(ROUTE_REPOSITORY)
    private readonly routeRepository: IRouteRepository,
  ) {}

  findAll(): Promise<Route[]> {
    return this.routeRepository.findAll();
  }

  async findById(id: string): Promise<Route> {
    const route = await this.routeRepository.findById(id);
    if (!route) throw new NotFoundException('Ruta no encontrada');
    return route;
  }

  create(dto: CreateRouteDto): Promise<Route> {
    return this.routeRepository.create({
      name: dto.name,
      description: dto.description ?? null,
      zoneId: dto.zoneId ?? null,
      scheduledDate: dto.scheduledDate,
      scheduledTime: dto.scheduledTime,
      operatorId: dto.operatorId ?? null,
      status: RouteStatus.PENDING,
    });
  }

  async update(id: string, dto: UpdateRouteDto): Promise<Route> {
    const route = await this.routeRepository.findById(id);
    if (!route) throw new NotFoundException('Ruta no encontrada');
    Object.assign(route, dto);
    return this.routeRepository.save(route);
  }

  async delete(id: string): Promise<void> {
    const route = await this.routeRepository.findById(id);
    if (!route) throw new NotFoundException('Ruta no encontrada');
    await this.routeRepository.delete(id);
  }

  async startRoute(id: string, operatorId: string): Promise<Route> {
    const route = await this.routeRepository.findById(id);
    if (!route) throw new NotFoundException('Ruta no encontrada');
    if (route.operatorId !== operatorId)
      throw new ForbiddenException('Esta ruta no está asignada a ti');
    if (route.status !== RouteStatus.PENDING)
      throw new ForbiddenException('La ruta no está en estado pendiente');
    route.status = RouteStatus.IN_PROGRESS;
    return this.routeRepository.save(route);
  }

  async finishRoute(id: string, operatorId: string): Promise<Route> {
    const route = await this.routeRepository.findById(id);
    if (!route) throw new NotFoundException('Ruta no encontrada');
    if (route.operatorId !== operatorId)
      throw new ForbiddenException('Esta ruta no está asignada a ti');
    if (route.status !== RouteStatus.IN_PROGRESS)
      throw new ForbiddenException('La ruta no está en progreso');
    route.status = RouteStatus.COMPLETED;
    return this.routeRepository.save(route);
  }

  async findMyRoute(operatorId: string): Promise<Route> {
    const today = new Date().toISOString().substring(0, 10); // 'YYYY-MM-DD'
    const route = await this.routeRepository.findByOperatorAndDate(
      operatorId,
      today,
    );
    if (!route)
      throw new NotFoundException('No tienes ruta asignada para hoy');
    return route;
  }
}
