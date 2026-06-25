import { Test, TestingModule } from '@nestjs/testing';
import { ZonesController } from './zones.controller';
import { ZonesService } from '../application/zones.service';
import { CreateZoneDto } from './dto/create-zone.dto';
import { UpdateZoneDto } from './dto/update-zone.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Shift } from '../domain/zone.entity';

describe('ZonesController', () => {
  let controller: ZonesController;
  let zonesService: jest.Mocked<ZonesService>;

  const mockGuard = {
    canActivate: jest.fn((context) => {
      const req = context.switchToHttp().getRequest();
      req.user = { sub: 'admin-uuid' };
      return true;
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ZonesController],
      providers: [
        {
          provide: ZonesService,
          useValue: {
            findAll: jest.fn(),
            findById: jest.fn(),
            create: jest.fn(),
            update: jest.fn(),
            remove: jest.fn(),
          },
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue(mockGuard)
      .overrideGuard(RolesGuard)
      .useValue(mockGuard)
      .compile();

    controller = module.get<ZonesController>(ZonesController);
    zonesService = module.get(ZonesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /zones', () => {
    it('debe llamar a zonesService.findAll', async () => {
      const expected = [{ id: 'uuid-1', name: 'Zona 05' }];
      zonesService.findAll.mockResolvedValue(expected as any);

      const result = await controller.findAll();

      expect(zonesService.findAll).toHaveBeenCalledTimes(1);
      expect(result).toBe(expected);
    });
  });

  describe('GET /zones/:id', () => {
    it('debe llamar a zonesService.findById con el ID', async () => {
      const expected = { id: 'zone-uuid', name: 'Zona 05' };
      zonesService.findById.mockResolvedValue(expected as any);

      const result = await controller.findOne('zone-uuid');

      expect(zonesService.findById).toHaveBeenCalledWith('zone-uuid');
      expect(result).toBe(expected);
    });
  });

  describe('POST /zones', () => {
    it('debe llamar a zonesService.create con el dto y req.user.sub', async () => {
      const dto: CreateZoneDto = {
        number: 5,
        name: 'Zona 05',
        collectionDays: 'Lunes, Miércoles, Viernes',
        collectionTime: '08:00',
        shift: Shift.MORNING,
        neighborhoods: ['Barrio Centro'],
      };
      const expected = { id: 'new-uuid', ...dto };
      zonesService.create.mockResolvedValue(expected as any);

      const result = await controller.create(dto, {
        user: { sub: 'admin-uuid' },
      } as any);

      expect(zonesService.create).toHaveBeenCalledWith(dto, 'admin-uuid');
      expect(result).toBe(expected);
    });
  });

  describe('PATCH /zones/:id', () => {
    it('debe llamar a zonesService.update con id, dto y req.user.sub', async () => {
      const dto: UpdateZoneDto = { name: 'Zona 05 Editada' };
      const expected = { id: 'zone-uuid', name: 'Zona 05 Editada' };
      zonesService.update.mockResolvedValue(expected as any);

      const result = await controller.update('zone-uuid', dto, {
        user: { sub: 'admin-uuid' },
      } as any);

      expect(zonesService.update).toHaveBeenCalledWith(
        'zone-uuid',
        dto,
        'admin-uuid',
      );
      expect(result).toBe(expected);
    });
  });

  describe('DELETE /zones/:id', () => {
    it('debe llamar a zonesService.remove con id y req.user.sub y retornar 204', async () => {
      zonesService.remove.mockResolvedValue(undefined);

      const result = await controller.remove('zone-uuid', {
        user: { sub: 'admin-uuid' },
      } as any);

      expect(zonesService.remove).toHaveBeenCalledWith(
        'zone-uuid',
        'admin-uuid',
      );
      expect(result).toBeUndefined();
    });
  });
});
