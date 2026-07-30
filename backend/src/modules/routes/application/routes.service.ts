import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { ROUTE_REPOSITORY } from '../domain/route.repository.interface';
import type {
  IRouteRepository,
  RouteFilters,
} from '../domain/route.repository.interface';
import { Route, RouteStatus } from '../domain/route.entity';
import { CreateRouteDto } from '../infrastructure/dto/create-route.dto';
import { UpdateRouteDto } from '../infrastructure/dto/update-route.dto';
import { UsersService } from '../../users/application/users.service';
import {
  NOTIFICATION_REPOSITORY,
  INotificationRepository,
} from '../../notifications/domain/notification.repository.interface';
import { NotificationType } from '../../notifications/domain/notification.entity';
import { Zone } from '../../zones/domain/zone.entity';
import { AuditService } from '../../audit/application/audit.service';

@Injectable()
export class RoutesService {
  constructor(
    @Inject(ROUTE_REPOSITORY)
    private readonly routeRepository: IRouteRepository,
    @Inject(NOTIFICATION_REPOSITORY)
    private readonly notificationRepository: INotificationRepository,
    private readonly usersService: UsersService,
    private readonly eventEmitter: EventEmitter2,
    private readonly auditService: AuditService,
    @InjectRepository(Zone)
    private readonly zoneRepo: Repository<Zone>,
  ) {}

  findAll(filters?: RouteFilters): Promise<Route[]> {
    return this.routeRepository.findAll(filters);
  }

  async findById(id: string): Promise<Route> {
    const route = await this.routeRepository.findById(id);
    if (!route) throw new NotFoundException('Ruta no encontrada');
    return route;
  }

  async create(dto: CreateRouteDto): Promise<Route> {
    const route = await this.routeRepository.create({
      name: dto.name,
      description: dto.description ?? null,
      zoneId: dto.zoneId ?? null,
      scheduledDate: dto.scheduledDate,
      scheduledTime: dto.scheduledTime,
      status: RouteStatus.PENDING,
    });

    return route;
  }

  async update(id: string, dto: UpdateRouteDto): Promise<Route> {
    const route = await this.routeRepository.findById(id);
    if (!route) throw new NotFoundException('Ruta no encontrada');

    const scheduleChanged =
      (dto.scheduledTime !== undefined && dto.scheduledTime !== route.scheduledTime) ||
      (dto.scheduledDate !== undefined && dto.scheduledDate !== route.scheduledDate);

    const oldTime = route.scheduledTime;
    const oldDate = route.scheduledDate;
    const prevOperatorId = route.operatorId;
    Object.assign(route, dto);
    const saved = await this.routeRepository.save(route);

    if (scheduleChanged && route.zoneId) {
      const zone = await this.zoneRepo.findOneBy({ id: route.zoneId });
      if (zone) {
        this.eventEmitter.emit('route.schedule.changed', {
          routeId: saved.id,
          routeName: saved.name,
          zoneId: zone.id,
          zoneNumber: zone.number,
          zoneName: zone.name,
          newTime: saved.scheduledTime,
          newDate: saved.scheduledDate,
          oldTime,
          oldDate,
          operatorId: saved.operatorId,
        });
      }
    }

    if (saved.operatorId && saved.operatorId !== prevOperatorId) {
      this.eventEmitter.emit('route.created', {
        routeId: saved.id,
        routeName: saved.name,
        operatorId: saved.operatorId,
      });
    }

    return saved;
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
    const saved = await this.routeRepository.save(route);

    this.eventEmitter.emit('route.started', {
      routeId: saved.id,
      routeName: saved.name,
      operatorId: saved.operatorId,
      operatorName: 'Operador',
    });

    return saved;
  }

  async finishRoute(id: string, operatorId: string): Promise<Route> {
    const route = await this.routeRepository.findById(id);
    if (!route) throw new NotFoundException('Ruta no encontrada');
    if (route.operatorId !== operatorId)
      throw new ForbiddenException('Esta ruta no está asignada a ti');
    if (route.status !== RouteStatus.IN_PROGRESS)
      throw new ForbiddenException('La ruta no está en progreso');
    route.status = RouteStatus.COMPLETED;
    const saved = await this.routeRepository.save(route);

    this.eventEmitter.emit('route.completed', {
      routeId: saved.id,
      routeName: saved.name,
      operatorId: saved.operatorId,
    });

    return saved;
  }

  async findMyRoute(operatorId: string): Promise<Route> {
    const today = new Date().toISOString().substring(0, 10); // 'YYYY-MM-DD'
    const route = await this.routeRepository.findByOperatorAndDate(
      operatorId,
      today,
    );
    if (!route) throw new NotFoundException('No tienes ruta asignada para hoy');
    return route;
  }

  async findMyRoutesToday(operatorId: string, date?: string): Promise<Route[]> {
    const now = new Date();
    const localDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const targetDate = date ?? localDate;
    return this.routeRepository.findByOperatorAndDateAll(
      operatorId,
      targetDate,
    );
  }

  async findMyHistory(operatorId: string, limit?: number): Promise<Route[]> {
    return this.routeRepository.findCompletedByOperator(operatorId, limit);
  }

  async findMyUpcoming(operatorId: string): Promise<Route[]> {
    const now = new Date();
    const fmt = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const fromDate = fmt(now);
    const toDate = new Date(now);
    toDate.setDate(toDate.getDate() + 7);
    const toStr = fmt(toDate);
    return this.routeRepository.findUpcomingByOperator(
      operatorId,
      fromDate,
      toStr,
    );
  }

  async logDashboardAccess(operatorId: string): Promise<void> {
    await this.auditService.log({
      entityType: 'dashboard',
      entityId: `operator:${operatorId}`,
      action: 'ACCESS',
      changes: { accessedAt: new Date().toISOString() },
      changedBy: operatorId,
    });
  }

  // Asigna un operador a una ruta, verificando conflictos de horario
  async assignOperator(
    routeId: string,
    operatorId: string,
    adminId: string,
  ): Promise<Route> {
    const route = await this.routeRepository.findById(routeId);
    if (!route) throw new NotFoundException('Ruta no encontrada');

    // Verificar que el operador no tenga otra ruta en el mismo horario
    const conflict = await this.routeRepository.findConflicting(
      operatorId,
      route.scheduledDate,
      route.scheduledTime,
      routeId,
    );
    if (conflict) {
      throw new ConflictException({
        message: 'El operador ya tiene una ruta asignada en este horario',
        conflict: {
          routeId: conflict.id,
          routeName: conflict.name,
          scheduledDate: conflict.scheduledDate,
          scheduledTime: conflict.scheduledTime,
        },
      });
    }

    route.operatorId = operatorId;
    const saved = await this.routeRepository.save(route);

    this.eventEmitter.emit('route.assigned', {
      routeId: saved.id,
      routeName: saved.name,
      operatorId,
      assignedBy: adminId,
    });

    return saved;
  }

  // Desasigna el operador de una ruta y la vuelve a pendiente
  async unassignOperator(routeId: string, adminId: string): Promise<Route> {
    const route = await this.routeRepository.findById(routeId);
    if (!route) throw new NotFoundException('Ruta no encontrada');
    if (!route.operatorId)
      throw new ConflictException('La ruta no tiene operador asignado');

    const previousOperatorId = route.operatorId;
    route.operatorId = null;
    route.status = RouteStatus.PENDING;
    const saved = await this.routeRepository.save(route);

    this.eventEmitter.emit('route.unassigned', {
      routeId: saved.id,
      routeName: saved.name,
      operatorId: previousOperatorId,
      unassignedBy: adminId,
    });

    return saved;
  }

  // Obtiene el historial de asignaciones/desasignaciones de una ruta
  async getAssignmentHistory(routeId: string) {
    const route = await this.routeRepository.findById(routeId);
    if (!route) throw new NotFoundException('Ruta no encontrada');

    const notifications =
      await this.notificationRepository.findByRelatedId(routeId);
    const history: {
      id: string;
      operatorId: string;
      operatorName: string;
      type: string;
      date: Date;
    }[] = [];

    for (const notif of notifications) {
      if (
        notif.type === NotificationType.ROUTE_ASSIGNED ||
        notif.type === NotificationType.ROUTE_UNASSIGNED
      ) {
        let operatorName = 'Desconocido';
        try {
          const user = await this.usersService.findById(notif.userId);
          operatorName = user.name;
        } catch {
          // si ya no existe el usuario, dejamos 'Desconocido'
        }
        history.push({
          id: notif.id,
          operatorId: notif.userId,
          operatorName,
          type: notif.type,
          date: notif.createdAt,
        });
      }
    }

    return history;
  }
}
