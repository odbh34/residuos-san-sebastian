import { Test, TestingModule } from '@nestjs/testing';
import { VehicleLocationsController } from './vehicle-locations.controller';
import { VehicleLocationsService } from '../application/vehicle-locations.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';

const mockGuard = {
  canActivate: jest.fn((context) => {
    const req = context.switchToHttp().getRequest();
    req.user = { id: 'citizen-uuid', role: 'citizen' };
    return true;
  }),
};

describe('VehicleLocationsController', () => {
  let controller: VehicleLocationsController;
  let service: jest.Mocked<VehicleLocationsService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [VehicleLocationsController],
      providers: [
        {
          provide: VehicleLocationsService,
          useValue: {
            findLatest: jest.fn(),
            findByRoute: jest.fn(),
          },
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue(mockGuard)
      .compile();

    controller = module.get<VehicleLocationsController>(VehicleLocationsController);
    service = module.get(VehicleLocationsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /vehicle-locations/:routeId/latest', () => {
    it('HU-22: debe retornar la última ubicación (autenticado)', async () => {
      const expected = {
        id: 'loc-uuid',
        routeId: 'route-uuid-1',
        latitude: -13.5443,
        longitude: -71.9233,
        createdAt: new Date('2026-07-26T22:52:55.485Z'),
      };
      service.findLatest.mockResolvedValue(expected as any);

      const result = await controller.findLatest('route-uuid-1');

      expect(service.findLatest).toHaveBeenCalledWith('route-uuid-1');
      expect(result).toEqual(expected);
    });

    it('HU-22: debe retornar null si no hay ubicaciones', async () => {
      service.findLatest.mockResolvedValue(null);

      const result = await controller.findLatest('route-uuid-1');

      expect(result).toBeNull();
    });
  });

  describe('GET /vehicle-locations/:routeId', () => {
    it('HU-22: debe retornar todas las ubicaciones (autenticado)', async () => {
      const expected = [
        {
          id: 'loc-1',
          routeId: 'route-uuid-1',
          latitude: -13.5443,
          longitude: -71.9233,
          createdAt: new Date('2026-07-26T22:50:00Z'),
        },
        {
          id: 'loc-2',
          routeId: 'route-uuid-1',
          latitude: -13.5445,
          longitude: -71.9235,
          createdAt: new Date('2026-07-26T22:51:00Z'),
        },
      ];
      service.findByRoute.mockResolvedValue(expected as any);

      const result = await controller.findByRoute('route-uuid-1');

      expect(service.findByRoute).toHaveBeenCalledWith('route-uuid-1');
      expect(result).toEqual(expected);
    });

    it('HU-22: debe retornar array vacío si no hay ubicaciones', async () => {
      service.findByRoute.mockResolvedValue([]);

      const result = await controller.findByRoute('route-uuid-1');

      expect(result).toEqual([]);
    });
  });
});
