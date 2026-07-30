import { Test, TestingModule } from '@nestjs/testing';
import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { RoutesService } from './routes.service';
import { ROUTE_REPOSITORY } from '../domain/route.repository.interface';
import type { IRouteRepository } from '../domain/route.repository.interface';
import { Route, RouteStatus } from '../domain/route.entity';
import { UsersService } from '../../users/application/users.service';
import { NOTIFICATION_REPOSITORY } from '../../notifications/domain/notification.repository.interface';
import type { INotificationRepository } from '../../notifications/domain/notification.repository.interface';
import { Zone } from '../../zones/domain/zone.entity';
import { AuditService } from '../../audit/application/audit.service';

const mockRoute = (overrides: Partial<Route> = {}): Route => ({
  id: 'route-uuid-1',
  name: 'Ruta 01',
  description: null,
  zoneId: 'zone-uuid-1',
  scheduledDate: '2026-06-24',
  scheduledTime: '08:00',
  status: RouteStatus.PENDING,
  operatorId: null,
  createdAt: new Date('2026-06-01'),
  updatedAt: new Date('2026-06-01'),
  ...overrides,
});

describe('RoutesService', () => {
  let service: RoutesService;
  let routeRepository: jest.Mocked<IRouteRepository>;
  let notificationRepository: jest.Mocked<INotificationRepository>;
  let usersService: jest.Mocked<UsersService>;
  let eventEmitter: jest.Mocked<EventEmitter2>;
  let auditService: jest.Mocked<AuditService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RoutesService,
        {
          provide: ROUTE_REPOSITORY,
          useValue: {
            findAll: jest.fn(),
            findById: jest.fn(),
            findByOperatorAndDate: jest.fn(),
            findByOperatorAndDateAll: jest.fn(),
            findCompletedByOperator: jest.fn(),
            findUpcomingByOperator: jest.fn(),
            findConflicting: jest.fn(),
            findByZoneId: jest.fn(),
            create: jest.fn(),
            save: jest.fn(),
            delete: jest.fn(),
          },
        },
        {
          provide: NOTIFICATION_REPOSITORY,
          useValue: {
            findByRelatedId: jest.fn(),
          },
        },
        {
          provide: UsersService,
          useValue: {
            findById: jest.fn(),
          },
        },
        {
          provide: EventEmitter2,
          useValue: {
            emit: jest.fn(),
          },
        },
        {
          provide: AuditService,
          useValue: {
            log: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(Zone),
          useValue: { findOne: jest.fn(), find: jest.fn() },
        },
      ],
    }).compile();

    service = module.get<RoutesService>(RoutesService);
    routeRepository = module.get(ROUTE_REPOSITORY);
    notificationRepository = module.get(NOTIFICATION_REPOSITORY);
    usersService = module.get(UsersService);
    eventEmitter = module.get(EventEmitter2);
    auditService = module.get(AuditService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it('debe retornar todas las rutas con filtros opcionales', async () => {
      const routes = [mockRoute()];
      routeRepository.findAll.mockResolvedValue(routes);

      const result = await service.findAll({ zoneId: 'zone-uuid-1' });

      expect(routeRepository.findAll).toHaveBeenCalledWith({
        zoneId: 'zone-uuid-1',
      });
      expect(result).toEqual(routes);
    });
  });

  describe('findById', () => {
    it('debe retornar la ruta cuando existe', async () => {
      const route = mockRoute();
      routeRepository.findById.mockResolvedValue(route);

      const result = await service.findById('route-uuid-1');

      expect(routeRepository.findById).toHaveBeenCalledWith('route-uuid-1');
      expect(result).toEqual(route);
    });

    it('debe lanzar NotFoundException si la ruta no existe', async () => {
      routeRepository.findById.mockResolvedValue(null);

      await expect(service.findById('no-existe')).rejects.toThrow(
        NotFoundException,
      );
      expect(routeRepository.findById).toHaveBeenCalledWith('no-existe');
    });
  });

  describe('create', () => {
    it('debe crear una ruta con estado PENDING', async () => {
      const dto = {
        name: 'Ruta Nueva',
        scheduledDate: '2026-07-01',
        scheduledTime: '09:00',
        zoneId: 'zone-uuid-2',
        description: 'Descripción',
      };
      const created = mockRoute({
        name: 'Ruta Nueva',
        scheduledDate: '2026-07-01',
        scheduledTime: '09:00',
        zoneId: 'zone-uuid-2',
        description: 'Descripción',
        status: RouteStatus.PENDING,
      });
      routeRepository.create.mockResolvedValue(created);

      const result = await service.create(dto);

      expect(routeRepository.create).toHaveBeenCalledWith({
        name: dto.name,
        description: dto.description,
        zoneId: dto.zoneId,
        scheduledDate: dto.scheduledDate,
        scheduledTime: dto.scheduledTime,
        status: RouteStatus.PENDING,
      });
      expect(result).toEqual(created);
    });

    it('debe crear una ruta sin zoneId ni description', async () => {
      const dto = {
        name: 'Ruta Minimal',
        scheduledDate: '2026-07-01',
        scheduledTime: '10:00',
      };
      const created = mockRoute({
        name: 'Ruta Minimal',
        scheduledDate: '2026-07-01',
        scheduledTime: '10:00',
        zoneId: null,
        description: null,
      });
      routeRepository.create.mockResolvedValue(created);

      const result = await service.create(dto);

      expect(routeRepository.create).toHaveBeenCalledWith({
        name: dto.name,
        description: null,
        zoneId: null,
        scheduledDate: dto.scheduledDate,
        scheduledTime: dto.scheduledTime,
        status: RouteStatus.PENDING,
      });
      expect(result).toEqual(created);
    });
  });

  describe('update', () => {
    it('debe actualizar una ruta y emitir route.created si se asigna operador', async () => {
      const existing = mockRoute({ operatorId: null });
      const dto = { name: 'Ruta Modificada', operatorId: 'operator-uuid' };
      const updated = mockRoute({
        name: 'Ruta Modificada',
        operatorId: 'operator-uuid',
      });

      routeRepository.findById.mockResolvedValue(existing);
      routeRepository.save.mockResolvedValue(updated);

      const result = await service.update('route-uuid-1', dto);

      expect(routeRepository.save).toHaveBeenCalled();
      expect(eventEmitter.emit).toHaveBeenCalledWith('route.created', {
        routeId: updated.id,
        routeName: updated.name,
        operatorId: 'operator-uuid',
      });
      expect(result).toEqual(updated);
    });

    it('debe NO emitir route.created si operatorId no cambió', async () => {
      const existing = mockRoute({ operatorId: 'operator-uuid' });
      const dto = { name: 'Ruta Modificada' };
      const updated = mockRoute({
        name: 'Ruta Modificada',
        operatorId: 'operator-uuid',
      });

      routeRepository.findById.mockResolvedValue(existing);
      routeRepository.save.mockResolvedValue(updated);

      await service.update('route-uuid-1', dto);

      expect(eventEmitter.emit).not.toHaveBeenCalled();
    });

    it('debe lanzar NotFoundException si la ruta no existe', async () => {
      routeRepository.findById.mockResolvedValue(null);

      await expect(
        service.update('no-existe', { name: 'Nuevo' }),
      ).rejects.toThrow(NotFoundException);
      expect(routeRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    it('debe eliminar una ruta existente', async () => {
      const route = mockRoute();
      routeRepository.findById.mockResolvedValue(route);
      routeRepository.delete.mockResolvedValue(undefined);

      await service.delete('route-uuid-1');

      expect(routeRepository.findById).toHaveBeenCalledWith('route-uuid-1');
      expect(routeRepository.delete).toHaveBeenCalledWith('route-uuid-1');
    });

    it('debe lanzar NotFoundException si la ruta no existe', async () => {
      routeRepository.findById.mockResolvedValue(null);

      await expect(service.delete('no-existe')).rejects.toThrow(
        NotFoundException,
      );
      expect(routeRepository.delete).not.toHaveBeenCalled();
    });
  });

  describe('findMyRoute', () => {
    it('debe retornar la ruta del operador para hoy', async () => {
      const route = mockRoute({ operatorId: 'operator-uuid' });
      routeRepository.findByOperatorAndDate.mockResolvedValue(route);

      const result = await service.findMyRoute('operator-uuid');

      const today = new Date().toISOString().substring(0, 10);
      expect(routeRepository.findByOperatorAndDate).toHaveBeenCalledWith(
        'operator-uuid',
        today,
      );
      expect(result).toEqual(route);
    });

    it('debe lanzar NotFoundException si no hay ruta para hoy', async () => {
      routeRepository.findByOperatorAndDate.mockResolvedValue(null);

      await expect(service.findMyRoute('operator-uuid')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findMyRoutesToday', () => {
    it('debe retornar las rutas del operador para la fecha actual', async () => {
      const routes = [mockRoute({ operatorId: 'operator-uuid' })];
      routeRepository.findByOperatorAndDateAll.mockResolvedValue(routes);

      const result = await service.findMyRoutesToday('operator-uuid');

      const now = new Date();
      const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      expect(routeRepository.findByOperatorAndDateAll).toHaveBeenCalledWith(
        'operator-uuid',
        today,
      );
      expect(result).toEqual(routes);
    });

    it('debe retornar rutas para una fecha específica', async () => {
      const routes = [
        mockRoute({ operatorId: 'operator-uuid', scheduledDate: '2026-07-05' }),
      ];
      routeRepository.findByOperatorAndDateAll.mockResolvedValue(routes);

      const result = await service.findMyRoutesToday(
        'operator-uuid',
        '2026-07-05',
      );

      expect(routeRepository.findByOperatorAndDateAll).toHaveBeenCalledWith(
        'operator-uuid',
        '2026-07-05',
      );
      expect(result).toEqual(routes);
    });

    it('debe retornar array vacío si no hay rutas', async () => {
      routeRepository.findByOperatorAndDateAll.mockResolvedValue([]);

      const result = await service.findMyRoutesToday('operator-uuid');

      expect(result).toEqual([]);
    });
  });

  describe('findMyHistory', () => {
    it('debe retornar rutas completadas del operador', async () => {
      const completed = [
        mockRoute({
          id: 'r1',
          status: RouteStatus.COMPLETED,
          updatedAt: new Date('2026-06-24T10:00:00'),
        }),
        mockRoute({
          id: 'r2',
          status: RouteStatus.COMPLETED,
          updatedAt: new Date('2026-06-23T09:00:00'),
        }),
      ];
      routeRepository.findCompletedByOperator.mockResolvedValue(completed);

      const result = await service.findMyHistory('operator-uuid');

      expect(routeRepository.findCompletedByOperator).toHaveBeenCalledWith(
        'operator-uuid',
        undefined,
      );
      expect(result).toEqual(completed);
    });

    it('debe aceptar un límite opcional', async () => {
      const routes = [mockRoute({ id: 'r1', status: RouteStatus.COMPLETED })];
      routeRepository.findCompletedByOperator.mockResolvedValue(routes);

      const result = await service.findMyHistory('operator-uuid', 5);

      expect(routeRepository.findCompletedByOperator).toHaveBeenCalledWith(
        'operator-uuid',
        5,
      );
      expect(result).toEqual(routes);
    });

    it('debe retornar array vacío si no hay historial', async () => {
      routeRepository.findCompletedByOperator.mockResolvedValue([]);

      const result = await service.findMyHistory('operator-uuid');

      expect(result).toEqual([]);
    });
  });

  describe('findMyUpcoming', () => {
    it('debe retornar próximas rutas del operador (7 días)', async () => {
      const upcoming = [
        mockRoute({
          id: 'r3',
          operatorId: 'operator-uuid',
          scheduledDate: '2026-06-30',
        }),
      ];
      routeRepository.findUpcomingByOperator.mockResolvedValue(upcoming);

      const fmt = (d: Date) =>
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const today = fmt(new Date());
      const future = new Date();
      future.setDate(future.getDate() + 7);
      const toStr = fmt(future);

      const result = await service.findMyUpcoming('operator-uuid');

      expect(routeRepository.findUpcomingByOperator).toHaveBeenCalledWith(
        'operator-uuid',
        today,
        toStr,
      );
      expect(result).toEqual(upcoming);
    });

    it('debe retornar array vacío si no hay próximas rutas', async () => {
      routeRepository.findUpcomingByOperator.mockResolvedValue([]);

      const result = await service.findMyUpcoming('operator-uuid');

      expect(result).toEqual([]);
    });
  });

  describe('logDashboardAccess', () => {
    it('debe registrar acceso al dashboard en auditoría', async () => {
      await service.logDashboardAccess('operator-uuid');

      expect(auditService.log).toHaveBeenCalledWith({
        entityType: 'dashboard',
        entityId: 'operator:operator-uuid',
        action: 'ACCESS',
        changes: { accessedAt: expect.any(String) },
        changedBy: 'operator-uuid',
      });
    });
  });

  describe('startRoute', () => {
    it('debe marcar ruta como IN_PROGRESS y emitir evento', async () => {
      const route = mockRoute({ operatorId: 'operator-uuid' });
      const updated = mockRoute({
        operatorId: 'operator-uuid',
        status: RouteStatus.IN_PROGRESS,
      });
      routeRepository.findById.mockResolvedValue(route);
      routeRepository.save.mockResolvedValue(updated);

      const result = await service.startRoute('route-uuid-1', 'operator-uuid');

      expect(routeRepository.save).toHaveBeenCalled();
      expect(result.status).toBe(RouteStatus.IN_PROGRESS);
      expect(eventEmitter.emit).toHaveBeenCalledWith('route.started', {
        routeId: updated.id,
        routeName: updated.name,
        operatorId: 'operator-uuid',
        operatorName: 'Operador',
      });
    });

    it('debe lanzar ForbiddenException si la ruta no pertenece al operador', async () => {
      const route = mockRoute({ operatorId: 'other-operator' });
      routeRepository.findById.mockResolvedValue(route);

      await expect(
        service.startRoute('route-uuid-1', 'operator-uuid'),
      ).rejects.toThrow(ForbiddenException);
      expect(routeRepository.save).not.toHaveBeenCalled();
    });

    it('debe lanzar ForbiddenException si la ruta no está PENDING', async () => {
      const route = mockRoute({
        operatorId: 'operator-uuid',
        status: RouteStatus.COMPLETED,
      });
      routeRepository.findById.mockResolvedValue(route);

      await expect(
        service.startRoute('route-uuid-1', 'operator-uuid'),
      ).rejects.toThrow(ForbiddenException);
      expect(routeRepository.save).not.toHaveBeenCalled();
    });

    it('debe lanzar NotFoundException si la ruta no existe', async () => {
      routeRepository.findById.mockResolvedValue(null);

      await expect(
        service.startRoute('no-existe', 'operator-uuid'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('finishRoute', () => {
    it('debe marcar ruta como COMPLETED y emitir evento', async () => {
      const route = mockRoute({
        operatorId: 'operator-uuid',
        status: RouteStatus.IN_PROGRESS,
      });
      const updated = mockRoute({
        operatorId: 'operator-uuid',
        status: RouteStatus.COMPLETED,
      });
      routeRepository.findById.mockResolvedValue(route);
      routeRepository.save.mockResolvedValue(updated);

      const result = await service.finishRoute('route-uuid-1', 'operator-uuid');

      expect(result.status).toBe(RouteStatus.COMPLETED);
      expect(eventEmitter.emit).toHaveBeenCalledWith('route.completed', {
        routeId: updated.id,
        routeName: updated.name,
        operatorId: 'operator-uuid',
      });
    });

    it('debe lanzar ForbiddenException si la ruta no pertenece al operador', async () => {
      const route = mockRoute({
        operatorId: 'other-operator',
        status: RouteStatus.IN_PROGRESS,
      });
      routeRepository.findById.mockResolvedValue(route);

      await expect(
        service.finishRoute('route-uuid-1', 'operator-uuid'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('debe lanzar ForbiddenException si la ruta no está IN_PROGRESS', async () => {
      const route = mockRoute({
        operatorId: 'operator-uuid',
        status: RouteStatus.PENDING,
      });
      routeRepository.findById.mockResolvedValue(route);

      await expect(
        service.finishRoute('route-uuid-1', 'operator-uuid'),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('assignOperator', () => {
    it('debe asignar operador y emitir route.assigned', async () => {
      const route = mockRoute({ operatorId: null });
      const updated = mockRoute({ operatorId: 'operator-uuid' });
      routeRepository.findById.mockResolvedValue(route);
      routeRepository.findConflicting.mockResolvedValue(null);
      routeRepository.save.mockResolvedValue(updated);

      const result = await service.assignOperator(
        'route-uuid-1',
        'operator-uuid',
        'admin-uuid',
      );

      expect(routeRepository.findConflicting).toHaveBeenCalledWith(
        'operator-uuid',
        route.scheduledDate,
        route.scheduledTime,
        'route-uuid-1',
      );
      expect(routeRepository.save).toHaveBeenCalled();
      expect(eventEmitter.emit).toHaveBeenCalledWith('route.assigned', {
        routeId: updated.id,
        routeName: updated.name,
        operatorId: 'operator-uuid',
        assignedBy: 'admin-uuid',
      });
      expect(result).toEqual(updated);
    });

    it('debe lanzar ConflictException si hay conflicto de horario', async () => {
      const route = mockRoute();
      const conflict = mockRoute({
        id: 'conflict-route',
        name: 'Ruta Conflictiva',
      });
      routeRepository.findById.mockResolvedValue(route);
      routeRepository.findConflicting.mockResolvedValue(conflict);

      await expect(
        service.assignOperator('route-uuid-1', 'operator-uuid', 'admin-uuid'),
      ).rejects.toThrow(ConflictException);
      expect(routeRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('unassignOperator', () => {
    it('debe desasignar operador, poner PENDING y emitir evento', async () => {
      const route = mockRoute({
        operatorId: 'operator-uuid',
        status: RouteStatus.IN_PROGRESS,
      });
      const updated = mockRoute({
        operatorId: null,
        status: RouteStatus.PENDING,
      });
      routeRepository.findById.mockResolvedValue(route);
      routeRepository.save.mockResolvedValue(updated);

      const result = await service.unassignOperator(
        'route-uuid-1',
        'admin-uuid',
      );

      expect(result.operatorId).toBeNull();
      expect(result.status).toBe(RouteStatus.PENDING);
      expect(eventEmitter.emit).toHaveBeenCalledWith('route.unassigned', {
        routeId: updated.id,
        routeName: updated.name,
        operatorId: 'operator-uuid',
        unassignedBy: 'admin-uuid',
      });
    });

    it('debe lanzar ConflictException si la ruta no tiene operador', async () => {
      const route = mockRoute({ operatorId: null });
      routeRepository.findById.mockResolvedValue(route);

      await expect(
        service.unassignOperator('route-uuid-1', 'admin-uuid'),
      ).rejects.toThrow(ConflictException);
      expect(routeRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('getAssignmentHistory', () => {
    it('debe retornar historial de asignaciones/desasignaciones', async () => {
      const route = mockRoute();
      routeRepository.findById.mockResolvedValue(route);
      notificationRepository.findByRelatedId.mockResolvedValue([
        {
          id: 'notif-1',
          userId: 'operator-uuid',
          type: 'route_assigned',
          createdAt: new Date('2026-06-24T08:00:00'),
          relatedId: 'route-uuid-1',
        } as any,
        {
          id: 'notif-2',
          userId: 'operator-uuid',
          type: 'route_unassigned',
          createdAt: new Date('2026-06-24T10:00:00'),
          relatedId: 'route-uuid-1',
        } as any,
      ]);
      usersService.findById.mockResolvedValue({
        id: 'operator-uuid',
        name: 'Juan Pérez',
      } as any);

      const history = await service.getAssignmentHistory('route-uuid-1');

      expect(history).toHaveLength(2);
      expect(history[0]).toMatchObject({
        id: 'notif-1',
        operatorId: 'operator-uuid',
        operatorName: 'Juan Pérez',
        type: 'route_assigned',
      });
      expect(history[1]).toMatchObject({
        id: 'notif-2',
        operatorId: 'operator-uuid',
        operatorName: 'Juan Pérez',
        type: 'route_unassigned',
      });
    });

    it('debe ignorar notificaciones que no son de asignación/desasignación', async () => {
      const route = mockRoute();
      routeRepository.findById.mockResolvedValue(route);
      notificationRepository.findByRelatedId.mockResolvedValue([
        {
          id: 'n1',
          userId: 'op',
          type: 'route_created',
          createdAt: new Date(),
          relatedId: 'r1',
        } as any,
        {
          id: 'n2',
          userId: 'op',
          type: 'route_completed',
          createdAt: new Date(),
          relatedId: 'r1',
        } as any,
      ]);

      const history = await service.getAssignmentHistory('route-uuid-1');

      expect(history).toHaveLength(0);
    });

    it('debe usar "Desconocido" si el usuario ya no existe', async () => {
      const route = mockRoute();
      routeRepository.findById.mockResolvedValue(route);
      notificationRepository.findByRelatedId.mockResolvedValue([
        {
          id: 'n1',
          userId: 'deleted-user',
          type: 'route_assigned',
          createdAt: new Date(),
          relatedId: 'r1',
        } as any,
      ]);
      usersService.findById.mockRejectedValue(new NotFoundException());

      const history = await service.getAssignmentHistory('route-uuid-1');

      expect(history[0].operatorName).toBe('Desconocido');
    });
  });
});
