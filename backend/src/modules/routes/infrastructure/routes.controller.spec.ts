import { Test, TestingModule } from '@nestjs/testing';
import { RoutesController } from './routes.controller';
import { RoutesService } from '../application/routes.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { CreateRouteDto } from './dto/create-route.dto';
import { UpdateRouteDto } from './dto/update-route.dto';
import { AssignOperatorDto } from './dto/assign-operator.dto';

const mockGuard = {
  canActivate: jest.fn((context) => {
    const req = context.switchToHttp().getRequest();
    req.user = { id: 'operator-uuid', sub: 'admin-uuid' };
    return true;
  }),
};

describe('RoutesController', () => {
  let controller: RoutesController;
  let routesService: jest.Mocked<RoutesService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RoutesController],
      providers: [
        {
          provide: RoutesService,
          useValue: {
            findAll: jest.fn(),
            findById: jest.fn(),
            create: jest.fn(),
            update: jest.fn(),
            delete: jest.fn(),
            findMyRoute: jest.fn(),
            findMyRoutesToday: jest.fn(),
            findMyHistory: jest.fn(),
            findMyUpcoming: jest.fn(),
            logDashboardAccess: jest.fn(),
            startRoute: jest.fn(),
            finishRoute: jest.fn(),
            assignOperator: jest.fn(),
            unassignOperator: jest.fn(),
            getAssignmentHistory: jest.fn(),
          },
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue(mockGuard)
      .overrideGuard(RolesGuard)
      .useValue(mockGuard)
      .compile();

    controller = module.get<RoutesController>(RoutesController);
    routesService = module.get(RoutesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /routes (público)', () => {
    it('debe llamar a routesService.findAll con filtros', async () => {
      const expected = [{ id: 'r1', name: 'Ruta 01' }];
      routesService.findAll.mockResolvedValue(expected as any);

      const result = await controller.findAll(
        'zone-1',
        '2026-07-01',
        'pending',
      );

      expect(routesService.findAll).toHaveBeenCalledWith({
        zoneId: 'zone-1',
        date: '2026-07-01',
        status: 'pending',
      });
      expect(result).toBe(expected);
    });

    it('debe llamar a routesService.findAll sin filtros', async () => {
      routesService.findAll.mockResolvedValue([]);

      await controller.findAll(undefined, undefined, undefined);

      expect(routesService.findAll).toHaveBeenCalledWith({
        zoneId: undefined,
        date: undefined,
        status: undefined,
      });
    });
  });

  describe('GET /routes/operator/my-route', () => {
    it('debe retornar la ruta del operador autenticado', async () => {
      const expected = {
        id: 'r1',
        name: 'Mi Ruta',
        operatorId: 'operator-uuid',
      };
      routesService.findMyRoute.mockResolvedValue(expected as any);

      const result = await controller.findMyRoute({
        id: 'operator-uuid',
      });

      expect(routesService.findMyRoute).toHaveBeenCalledWith('operator-uuid');
      expect(result).toBe(expected);
    });
  });

  describe('GET /routes/operator/today', () => {
    it('debe retornar rutas de hoy y registrar acceso', async () => {
      const expected = [
        { id: 'r1', name: 'Ruta 01', operatorId: 'operator-uuid' },
      ];
      routesService.findMyRoutesToday.mockResolvedValue(expected as any);
      routesService.logDashboardAccess.mockResolvedValue(undefined);

      const result = await controller.findMyRoutesToday(
        { id: 'operator-uuid' },
        undefined,
      );

      expect(routesService.logDashboardAccess).toHaveBeenCalledWith(
        'operator-uuid',
      );
      expect(routesService.findMyRoutesToday).toHaveBeenCalledWith(
        'operator-uuid',
        undefined,
      );
      expect(result).toBe(expected);
    });

    it('debe aceptar filtro de fecha', async () => {
      routesService.findMyRoutesToday.mockResolvedValue([]);

      await controller.findMyRoutesToday({ id: 'operator-uuid' }, '2026-07-05');

      expect(routesService.findMyRoutesToday).toHaveBeenCalledWith(
        'operator-uuid',
        '2026-07-05',
      );
    });
  });

  describe('GET /routes/operator/history', () => {
    it('debe retornar el historial del operador autenticado', async () => {
      const expected = [{ id: 'r1', status: 'completed' }];
      routesService.findMyHistory.mockResolvedValue(expected as any);

      const result = await controller.findMyHistory({
        id: 'operator-uuid',
      });

      expect(routesService.findMyHistory).toHaveBeenCalledWith('operator-uuid');
      expect(result).toBe(expected);
    });
  });

  describe('GET /routes/operator/upcoming', () => {
    it('debe retornar las próximas rutas del operador', async () => {
      const expected = [{ id: 'r1', scheduledDate: '2026-07-10' }];
      routesService.findMyUpcoming.mockResolvedValue(expected as any);

      const result = await controller.findMyUpcoming({
        id: 'operator-uuid',
      });

      expect(routesService.findMyUpcoming).toHaveBeenCalledWith(
        'operator-uuid',
      );
      expect(result).toBe(expected);
    });
  });

  describe('GET /routes/:id (público)', () => {
    it('debe retornar detalle de una ruta', async () => {
      const expected = { id: 'route-uuid', name: 'Ruta' };
      routesService.findById.mockResolvedValue(expected as any);

      const result = await controller.findOne('route-uuid');

      expect(routesService.findById).toHaveBeenCalledWith('route-uuid');
      expect(result).toBe(expected);
    });
  });

  describe('GET /routes/:id/assignment-history (admin)', () => {
    it('debe retornar historial de asignaciones', async () => {
      const expected = [{ id: 'n1', operatorId: 'op', type: 'route_assigned' }];
      routesService.getAssignmentHistory.mockResolvedValue(expected as any);

      const result = await controller.getAssignmentHistory('route-uuid');

      expect(routesService.getAssignmentHistory).toHaveBeenCalledWith(
        'route-uuid',
      );
      expect(result).toBe(expected);
    });
  });

  describe('POST /routes (admin)', () => {
    it('debe crear una ruta', async () => {
      const dto: CreateRouteDto = {
        name: 'Ruta Nueva',
        scheduledDate: '2026-07-01',
        scheduledTime: '08:00',
        zoneId: 'zone-uuid',
        description: 'Desc',
      };
      const expected = { id: 'new-uuid', ...dto };
      routesService.create.mockResolvedValue(expected as any);

      const result = await controller.create(dto);

      expect(routesService.create).toHaveBeenCalledWith(dto);
      expect(result).toBe(expected);
    });
  });

  describe('PATCH /routes/:id (admin)', () => {
    it('debe actualizar una ruta', async () => {
      const dto: UpdateRouteDto = { name: 'Ruta Editada' };
      const expected = { id: 'r1', name: 'Ruta Editada' };
      routesService.update.mockResolvedValue(expected as any);

      const result = await controller.update('r1', dto);

      expect(routesService.update).toHaveBeenCalledWith('r1', dto);
      expect(result).toBe(expected);
    });
  });

  describe('PATCH /routes/:id/assign (admin)', () => {
    it('debe asignar operador usando el adminId del token', async () => {
      const dto: AssignOperatorDto = { operatorId: 'op-uuid' };
      const expected = { id: 'r1', operatorId: 'op-uuid' };
      routesService.assignOperator.mockResolvedValue(expected as any);

      const result = await controller.assignOperator('r1', dto, {
        id: 'admin-uuid',
      });

      expect(routesService.assignOperator).toHaveBeenCalledWith(
        'r1',
        'op-uuid',
        'admin-uuid',
      );
      expect(result).toBe(expected);
    });
  });

  describe('PATCH /routes/:id/unassign (admin)', () => {
    it('debe desasignar operador usando el adminId del token', async () => {
      const expected = { id: 'r1', operatorId: null };
      routesService.unassignOperator.mockResolvedValue(expected as any);

      const result = await controller.unassignOperator('r1', {
        id: 'admin-uuid',
      });

      expect(routesService.unassignOperator).toHaveBeenCalledWith(
        'r1',
        'admin-uuid',
      );
      expect(result).toBe(expected);
    });
  });

  describe('DELETE /routes/:id (admin)', () => {
    it('debe eliminar una ruta y retornar 204', async () => {
      routesService.delete.mockResolvedValue(undefined);

      const result = await controller.delete('route-uuid');

      expect(routesService.delete).toHaveBeenCalledWith('route-uuid');
      expect(result).toBeUndefined();
    });
  });

  describe('PATCH /routes/:id/start (operador)', () => {
    it('debe iniciar ruta con el ID del operador autenticado', async () => {
      const expected = { id: 'r1', status: 'in_progress' };
      routesService.startRoute.mockResolvedValue(expected as any);

      const result = await controller.startRoute('r1', {
        id: 'operator-uuid',
      });

      expect(routesService.startRoute).toHaveBeenCalledWith(
        'r1',
        'operator-uuid',
      );
      expect(result).toBe(expected);
    });
  });

  describe('PATCH /routes/:id/finish (operador)', () => {
    it('debe finalizar ruta con el ID del operador autenticado', async () => {
      const expected = { id: 'r1', status: 'completed' };
      routesService.finishRoute.mockResolvedValue(expected as any);

      const result = await controller.finishRoute('r1', {
        id: 'operator-uuid',
      });

      expect(routesService.finishRoute).toHaveBeenCalledWith(
        'r1',
        'operator-uuid',
      );
      expect(result).toBe(expected);
    });
  });
});
