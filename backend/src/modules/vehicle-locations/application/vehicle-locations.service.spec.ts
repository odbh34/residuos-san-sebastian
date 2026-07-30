import { Test, TestingModule } from '@nestjs/testing';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { VehicleLocationsService } from './vehicle-locations.service';
import { RouteMonitorService } from './route-monitor.service';
import {
  VEHICLE_LOCATION_REPOSITORY,
  IVehicleLocationRepository,
} from '../domain/vehicle-location.repository.interface';
import { VehicleLocation } from '../domain/vehicle-location.entity';

const mockLocation = (overrides: Partial<VehicleLocation> = {}): VehicleLocation => ({
  id: 'loc-uuid-1',
  routeId: 'route-uuid-1',
  latitude: -13.5443,
  longitude: -71.9233,
  createdAt: new Date('2026-07-26T22:52:55.485Z'),
  ...overrides,
});

describe('VehicleLocationsService', () => {
  let service: VehicleLocationsService;
  let repo: jest.Mocked<IVehicleLocationRepository>;
  let eventEmitter: jest.Mocked<EventEmitter2>;
  let routeMonitor: jest.Mocked<RouteMonitorService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VehicleLocationsService,
        {
          provide: VEHICLE_LOCATION_REPOSITORY,
          useValue: {
            create: jest.fn(),
            findLatestByRoute: jest.fn(),
            findByRoute: jest.fn(),
          },
        },
        {
          provide: RouteMonitorService,
          useValue: {
            checkDeviation: jest.fn(),
            checkDelay: jest.fn(),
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

    service = module.get<VehicleLocationsService>(VehicleLocationsService);
    repo = module.get(VEHICLE_LOCATION_REPOSITORY);
    eventEmitter = module.get(EventEmitter2);
    routeMonitor = module.get(RouteMonitorService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('HU-22: debe guardar ubicación, monitorear desviación/demor y emitir evento', async () => {
      const dto = {
        routeId: 'route-uuid-1',
        latitude: -13.5443,
        longitude: -71.9233,
      };
      const created = mockLocation();
      repo.create.mockResolvedValue(created);

      const result = await service.create(dto);

      expect(repo.create).toHaveBeenCalledWith(dto);
      expect(routeMonitor.checkDeviation).toHaveBeenCalledWith(
        dto.routeId,
        dto.latitude,
        dto.longitude,
      );
      expect(routeMonitor.checkDelay).toHaveBeenCalledWith(dto.routeId);
      expect(eventEmitter.emit).toHaveBeenCalledWith('vehicle.location.updated', {
        routeId: created.routeId,
        latitude: created.latitude,
        longitude: created.longitude,
        createdAt: created.createdAt,
      });
      expect(result).toEqual(created);
    });
  });

  describe('createBatch', () => {
    it('HU-22: debe guardar todas las ubicaciones y monitorear solo la última', async () => {
      const dtos = [
        { routeId: 'route-uuid-1', latitude: -13.5443, longitude: -71.9233 },
        { routeId: 'route-uuid-1', latitude: -13.5445, longitude: -71.9235 },
      ];
      const loc1 = mockLocation({
        id: 'loc-1',
        latitude: -13.5443,
        longitude: -71.9233,
        createdAt: new Date('2026-07-26T22:52:55.000Z'),
      });
      const loc2 = mockLocation({
        id: 'loc-2',
        latitude: -13.5445,
        longitude: -71.9235,
        createdAt: new Date('2026-07-26T22:52:56.000Z'),
      });
      repo.create
        .mockResolvedValueOnce(loc1)
        .mockResolvedValueOnce(loc2);

      const result = await service.createBatch(dtos);

      expect(repo.create).toHaveBeenCalledTimes(2);
      expect(repo.create).toHaveBeenCalledWith(dtos[0]);
      expect(repo.create).toHaveBeenCalledWith(dtos[1]);
      expect(routeMonitor.checkDeviation).toHaveBeenCalledTimes(1);
      expect(routeMonitor.checkDeviation).toHaveBeenCalledWith(
        'route-uuid-1',
        -13.5445,
        -71.9235,
      );
      expect(routeMonitor.checkDelay).toHaveBeenCalledTimes(1);
      expect(routeMonitor.checkDelay).toHaveBeenCalledWith('route-uuid-1');
      expect(eventEmitter.emit).toHaveBeenCalledTimes(1);
      expect(eventEmitter.emit).toHaveBeenCalledWith('vehicle.location.updated', {
        routeId: loc2.routeId,
        latitude: loc2.latitude,
        longitude: loc2.longitude,
        createdAt: loc2.createdAt,
      });
      expect(result).toEqual([loc1, loc2]);
    });

    it('HU-22: no debe monitorear ni emitir si el array está vacío', async () => {
      const result = await service.createBatch([]);

      expect(repo.create).not.toHaveBeenCalled();
      expect(routeMonitor.checkDeviation).not.toHaveBeenCalled();
      expect(routeMonitor.checkDelay).not.toHaveBeenCalled();
      expect(eventEmitter.emit).not.toHaveBeenCalled();
      expect(result).toEqual([]);
    });
  });

  describe('findLatest', () => {
    it('HU-22: debe retornar la última ubicación de una ruta', async () => {
      const location = mockLocation();
      repo.findLatestByRoute.mockResolvedValue(location);

      const result = await service.findLatest('route-uuid-1');

      expect(repo.findLatestByRoute).toHaveBeenCalledWith('route-uuid-1');
      expect(result).toEqual(location);
    });

    it('HU-22: debe retornar null si no hay ubicaciones', async () => {
      repo.findLatestByRoute.mockResolvedValue(null);

      const result = await service.findLatest('route-uuid-1');

      expect(result).toBeNull();
    });
  });

  describe('findByRoute', () => {
    it('HU-22: debe retornar todas las ubicaciones de una ruta', async () => {
      const locations = [
        mockLocation({ id: 'loc-1', createdAt: new Date('2026-07-26T22:50:00Z') }),
        mockLocation({ id: 'loc-2', createdAt: new Date('2026-07-26T22:51:00Z') }),
      ];
      repo.findByRoute.mockResolvedValue(locations);

      const result = await service.findByRoute('route-uuid-1');

      expect(repo.findByRoute).toHaveBeenCalledWith('route-uuid-1');
      expect(result).toEqual(locations);
    });

    it('HU-22: debe retornar array vacío si no hay ubicaciones', async () => {
      repo.findByRoute.mockResolvedValue([]);

      const result = await service.findByRoute('route-uuid-1');

      expect(result).toEqual([]);
    });
  });
});
