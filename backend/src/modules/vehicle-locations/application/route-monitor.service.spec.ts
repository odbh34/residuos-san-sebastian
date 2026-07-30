import { Test, TestingModule } from '@nestjs/testing';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { RouteMonitorService } from './route-monitor.service';
import {
  ROUTE_STOP_REPOSITORY,
  IRouteStopRepository,
} from '../../route-stops/domain/route-stop.repository.interface';
import {
  ROUTE_REPOSITORY,
  IRouteRepository,
} from '../../routes/domain/route.repository.interface';
import { RouteStop } from '../../route-stops/domain/route-stop.entity';
import { Route, RouteStatus } from '../../routes/domain/route.entity';

const mockStop = (overrides: Partial<RouteStop> = {}): RouteStop => ({
  id: 'stop-uuid-1',
  routeId: 'route-uuid-1',
  order: 1,
  latitude: -13.54,
  longitude: -71.93,
  label: 'Parada 1',
  createdAt: new Date(),
  ...overrides,
});

const mockRoute = (overrides: Partial<Route> = {}): Route => ({
  id: 'route-uuid-1',
  name: 'Ruta 01',
  description: null,
  zoneId: 'zone-uuid-1',
  scheduledDate: '2026-07-29',
  scheduledTime: '08:00',
  status: RouteStatus.IN_PROGRESS,
  operatorId: 'operator-uuid',
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

describe('RouteMonitorService', () => {
  let service: RouteMonitorService;
  let stopRepo: jest.Mocked<IRouteStopRepository>;
  let routeRepo: jest.Mocked<IRouteRepository>;
  let eventEmitter: jest.Mocked<EventEmitter2>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RouteMonitorService,
        {
          provide: ROUTE_STOP_REPOSITORY,
          useValue: {
            findByRoute: jest.fn(),
          },
        },
        {
          provide: ROUTE_REPOSITORY,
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
      ],
    }).compile();

    service = module.get<RouteMonitorService>(RouteMonitorService);
    stopRepo = module.get(ROUTE_STOP_REPOSITORY);
    routeRepo = module.get(ROUTE_REPOSITORY);
    eventEmitter = module.get(EventEmitter2);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('checkDeviation', () => {
    it('HU-22: no debe emitir alerta si el vehículo está cerca de la ruta (<200m)', async () => {
      const stops = [
        mockStop({ latitude: -13.541819, longitude: -71.930385 }),
        mockStop({ latitude: -13.542018, longitude: -71.930362 }),
      ];
      stopRepo.findByRoute.mockResolvedValue(stops);

      await service.checkDeviation(
        'route-uuid-1',
        -13.5419,
        -71.9304,
      );

      expect(eventEmitter.emit).not.toHaveBeenCalled();
    });

    it('HU-22: debe emitir alert.deviation si el vehículo se desvía >200m', async () => {
      const stops = [
        mockStop({ latitude: -13.541819, longitude: -71.930385 }),
        mockStop({ latitude: -13.542018, longitude: -71.930362 }),
      ];
      stopRepo.findByRoute.mockResolvedValue(stops);

      await service.checkDeviation(
        'route-uuid-1',
        -13.55,
        -71.94,
      );

      expect(eventEmitter.emit).toHaveBeenCalledTimes(1);
      expect(eventEmitter.emit).toHaveBeenCalledWith(
        'alert.deviation',
        expect.objectContaining({
          routeId: 'route-uuid-1',
          latitude: -13.55,
          longitude: -71.94,
          deviationMeters: expect.any(Number),
          timestamp: expect.any(Date),
        }),
      );
      const callArg = (eventEmitter.emit as jest.Mock).mock.calls[0][1];
      expect(callArg.deviationMeters).toBeGreaterThan(200);
    });

    it('HU-22: no debe emitir si hay menos de 2 paradas', async () => {
      stopRepo.findByRoute.mockResolvedValue([mockStop()]);

      await service.checkDeviation('route-uuid-1', -13.55, -71.94);

      expect(eventEmitter.emit).not.toHaveBeenCalled();
    });

    it('HU-22: debe respetar el debounce de 5 min entre alertas de desviación', async () => {
      const stops = [
        mockStop({ latitude: -13.541819, longitude: -71.930385 }),
        mockStop({ latitude: -13.542018, longitude: -71.930362 }),
      ];
      stopRepo.findByRoute.mockResolvedValue(stops);

      const now = Date.now();
      jest.spyOn(Date, 'now').mockReturnValue(now);

      await service.checkDeviation('route-uuid-1', -13.55, -71.94);
      expect(eventEmitter.emit).toHaveBeenCalledTimes(1);

      await service.checkDeviation('route-uuid-1', -13.55, -71.94);
      expect(eventEmitter.emit).toHaveBeenCalledTimes(1);

      jest.spyOn(Date, 'now').mockReturnValue(now + 5 * 60 * 1000 + 1);

      await service.checkDeviation('route-uuid-1', -13.55, -71.94);
      expect(eventEmitter.emit).toHaveBeenCalledTimes(2);

      jest.restoreAllMocks();
    });
  });

  describe('checkDelay', () => {
    it('HU-22: no debe emitir alerta si la ruta no está IN_PROGRESS', async () => {
      const route = mockRoute({ status: RouteStatus.PENDING });
      routeRepo.findById.mockResolvedValue(route);

      await service.checkDelay('route-uuid-1');

      expect(eventEmitter.emit).not.toHaveBeenCalled();
    });

    it('HU-22: debe emitir alert.delay si la ruta excede el tiempo programado + 15 min', async () => {
      const updatedAt = new Date(Date.now() - 40 * 60 * 1000);
      const route = mockRoute({
        status: RouteStatus.IN_PROGRESS,
        scheduledTime: '00:15',
        updatedAt,
      });
      routeRepo.findById.mockResolvedValue(route);

      await service.checkDelay('route-uuid-1');

      expect(eventEmitter.emit).toHaveBeenCalledTimes(1);
      expect(eventEmitter.emit).toHaveBeenCalledWith(
        'alert.delay',
        expect.objectContaining({
          routeId: 'route-uuid-1',
          elapsedMinutes: expect.any(Number),
          timestamp: expect.any(Date),
        }),
      );
    });

    it('HU-22: no debe emitir alerta si no excede el tiempo programado + 15 min', async () => {
      const updatedAt = new Date(Date.now() - 5 * 60 * 1000);
      const route = mockRoute({
        status: RouteStatus.IN_PROGRESS,
        scheduledTime: '08:00',
        updatedAt,
      });
      routeRepo.findById.mockResolvedValue(route);

      await service.checkDelay('route-uuid-1');

      expect(eventEmitter.emit).not.toHaveBeenCalled();
    });
  });
});
