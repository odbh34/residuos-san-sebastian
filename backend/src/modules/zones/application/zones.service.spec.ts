import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { ZonesService } from './zones.service';
import { ZONE_REPOSITORY } from '../domain/zone.repository.interface';
import type { IZoneRepository } from '../domain/zone.repository.interface';
import { ROUTE_REPOSITORY } from '../../routes/domain/route.repository.interface';
import type { IRouteRepository } from '../../routes/domain/route.repository.interface';
import { AuditService } from '../../audit/application/audit.service';
import { Zone, Shift } from '../domain/zone.entity';
import { Route, RouteStatus } from '../../routes/domain/route.entity';
import { CreateZoneDto } from '../infrastructure/dto/create-zone.dto';
import { UpdateZoneDto } from '../infrastructure/dto/update-zone.dto';

const mockZone = (overrides: Partial<Zone> = {}): Zone => ({
  id: 'zone-uuid-1',
  number: 5,
  name: 'Zona 05',
  collectionDays: 'Lunes, Miércoles, Viernes',
  collectionTime: '08:00',
  shift: Shift.MORNING,
  neighborhoods: ['Barrio Centro', 'Barrio Norte'],
  geometry: {
    type: 'Polygon',
    coordinates: [
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
        [0, 0],
      ],
    ],
  },
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
  ...overrides,
});

const mockRoute = (overrides: Partial<Route> = {}): Route => ({
  id: 'route-uuid-1',
  name: 'Ruta 01',
  description: null,
  zoneId: 'zone-uuid-1',
  scheduledDate: '2026-06-24',
  scheduledTime: '08:00',
  status: RouteStatus.PENDING,
  operatorId: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

describe('ZonesService', () => {
  let service: ZonesService;
  let zoneRepository: jest.Mocked<IZoneRepository>;
  let routeRepository: jest.Mocked<IRouteRepository>;
  let auditService: jest.Mocked<AuditService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ZonesService,
        {
          provide: ZONE_REPOSITORY,
          useValue: {
            findAll: jest.fn(),
            findById: jest.fn(),
            findByNumber: jest.fn(),
            create: jest.fn(),
            save: jest.fn(),
            delete: jest.fn(),
          },
        },
        {
          provide: ROUTE_REPOSITORY,
          useValue: {
            findByZoneId: jest.fn(),
          },
        },
        {
          provide: AuditService,
          useValue: {
            log: jest.fn(),
          },
        },
        {
          provide: EventEmitter2,
          useValue: { emit: jest.fn() },
        },
      ],
    }).compile();

    service = module.get<ZonesService>(ZonesService);
    zoneRepository = module.get(ZONE_REPOSITORY);
    routeRepository = module.get(ROUTE_REPOSITORY);
    auditService = module.get(AuditService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it('debe retornar todas las zonas ordenadas', async () => {
      const zones = [
        mockZone({ number: 1 }),
        mockZone({ id: 'uuid-2', number: 2 }),
      ];
      zoneRepository.findAll.mockResolvedValue(zones);

      const result = await service.findAll();

      expect(zoneRepository.findAll).toHaveBeenCalledTimes(1);
      expect(result).toEqual(zones);
    });
  });

  describe('findById', () => {
    it('debe retornar la zona cuando existe', async () => {
      const zone = mockZone();
      zoneRepository.findById.mockResolvedValue(zone);

      const result = await service.findById('zone-uuid-1');

      expect(zoneRepository.findById).toHaveBeenCalledWith('zone-uuid-1');
      expect(result).toEqual(zone);
    });

    it('debe lanzar NotFoundException si la zona no existe', async () => {
      zoneRepository.findById.mockResolvedValue(null);

      await expect(service.findById('no-existe')).rejects.toThrow(
        NotFoundException,
      );
      expect(zoneRepository.findById).toHaveBeenCalledWith('no-existe');
    });
  });

  describe('create', () => {
    const createDto: CreateZoneDto = {
      number: 5,
      name: 'Zona 05',
      collectionDays: 'Lunes, Miércoles, Viernes',
      collectionTime: '08:00',
      shift: Shift.MORNING,
      neighborhoods: ['Barrio Centro', 'Barrio Norte'],
    };

    it('debe crear una zona y registrar auditoría', async () => {
      const zone = mockZone();
      zoneRepository.findByNumber.mockResolvedValue(null);
      zoneRepository.create.mockResolvedValue(zone);

      const result = await service.create(createDto, 'admin-uuid');

      expect(zoneRepository.findByNumber).toHaveBeenCalledWith(5);
      expect(zoneRepository.create).toHaveBeenCalledWith(createDto);
      expect(auditService.log).toHaveBeenCalledWith({
        entityType: 'zone',
        entityId: zone.id,
        action: 'CREATE',
        changes: {
          number: zone.number,
          name: zone.name,
          collectionDays: zone.collectionDays,
          collectionTime: zone.collectionTime,
          shift: zone.shift,
          neighborhoods: zone.neighborhoods,
          geometry: zone.geometry,
        },
        changedBy: 'admin-uuid',
      });
      expect(result).toEqual(zone);
    });

    it('debe lanzar ConflictException si el número de zona ya existe', async () => {
      zoneRepository.findByNumber.mockResolvedValue(mockZone());

      await expect(service.create(createDto, 'admin-uuid')).rejects.toThrow(
        ConflictException,
      );
      expect(zoneRepository.create).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('debe actualizar una zona sin cambios de horario y registrar auditoría', async () => {
      const zone = mockZone();
      const dto: UpdateZoneDto = { name: 'Zona 05 Actualizada' };
      const updated = mockZone({ name: 'Zona 05 Actualizada' });

      zoneRepository.findById.mockResolvedValue(zone);
      zoneRepository.save.mockResolvedValue(updated);

      const result = await service.update('zone-uuid-1', dto, 'admin-uuid');

      expect(zoneRepository.findById).toHaveBeenCalledWith('zone-uuid-1');
      expect(zoneRepository.save).toHaveBeenCalledWith(updated);
      expect(routeRepository.findByZoneId).not.toHaveBeenCalled();
      expect(auditService.log).toHaveBeenCalledWith({
        entityType: 'zone',
        entityId: 'zone-uuid-1',
        action: 'UPDATE',
        changes: { name: { from: 'Zona 05', to: 'Zona 05 Actualizada' } },
        changedBy: 'admin-uuid',
      });
      expect(result).toEqual(updated);
    });

    it('debe lanzar NotFoundException si la zona no existe', async () => {
      zoneRepository.findById.mockResolvedValue(null);

      await expect(
        service.update('no-existe', { name: 'Nuevo' }),
      ).rejects.toThrow(NotFoundException);
      expect(zoneRepository.save).not.toHaveBeenCalled();
    });

    it('debe lanzar ConflictException si el nuevo número ya está en uso', async () => {
      const zone = mockZone({ number: 5 });
      const dto: UpdateZoneDto = { number: 10 };
      zoneRepository.findById.mockResolvedValue(zone);
      zoneRepository.findByNumber.mockResolvedValue(
        mockZone({ id: 'other', number: 10 }),
      );

      await expect(service.update('zone-uuid-1', dto)).rejects.toThrow(
        ConflictException,
      );
      expect(zoneRepository.save).not.toHaveBeenCalled();
    });

    it('debe actualizar horario si no hay rutas activas', async () => {
      const zone = mockZone({ collectionDays: 'Lunes' });
      const dto: UpdateZoneDto = { collectionDays: 'Martes' };
      const updated = mockZone({ ...zone, collectionDays: 'Martes' });

      zoneRepository.findById.mockResolvedValue(zone);
      routeRepository.findByZoneId.mockResolvedValue([]);
      zoneRepository.save.mockResolvedValue(updated);

      const result = await service.update('zone-uuid-1', dto, 'admin-uuid');

      expect(routeRepository.findByZoneId).toHaveBeenCalledWith('zone-uuid-1');
      expect(zoneRepository.save).toHaveBeenCalled();
      expect(auditService.log).toHaveBeenCalledWith({
        entityType: 'zone',
        entityId: 'zone-uuid-1',
        action: 'UPDATE',
        changes: { collectionDays: { from: 'Lunes', to: 'Martes' } },
        changedBy: 'admin-uuid',
      });
      expect(result).toEqual(updated);
    });

    it('debe lanzar ConflictException si cambia el horario y hay rutas activas', async () => {
      const zone = mockZone({ collectionTime: '08:00' });
      const dto: UpdateZoneDto = { collectionTime: '10:00' };
      const activeRoute = mockRoute({ status: RouteStatus.IN_PROGRESS });

      zoneRepository.findById.mockResolvedValue(zone);
      routeRepository.findByZoneId.mockResolvedValue([activeRoute]);

      await expect(
        service.update('zone-uuid-1', dto, 'admin-uuid'),
      ).rejects.toThrow(ConflictException);
      expect(zoneRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('debe eliminar una zona y registrar auditoría', async () => {
      const zone = mockZone();
      zoneRepository.findById.mockResolvedValue(zone);
      routeRepository.findByZoneId.mockResolvedValue([]);
      zoneRepository.delete.mockResolvedValue(undefined);

      await service.remove('zone-uuid-1', 'admin-uuid');

      expect(zoneRepository.findById).toHaveBeenCalledWith('zone-uuid-1');
      expect(routeRepository.findByZoneId).toHaveBeenCalledWith('zone-uuid-1');
      expect(auditService.log).toHaveBeenCalledWith({
        entityType: 'zone',
        entityId: 'zone-uuid-1',
        action: 'DELETE',
        changes: { number: 5, name: 'Zona 05' },
        changedBy: 'admin-uuid',
      });
      expect(zoneRepository.delete).toHaveBeenCalledWith('zone-uuid-1');
    });

    it('debe lanzar NotFoundException si la zona no existe', async () => {
      zoneRepository.findById.mockResolvedValue(null);

      await expect(service.remove('no-existe')).rejects.toThrow(
        NotFoundException,
      );
      expect(zoneRepository.delete).not.toHaveBeenCalled();
    });

    it('debe lanzar ConflictException si tiene rutas activas', async () => {
      const zone = mockZone();
      const activeRoute = mockRoute({ status: RouteStatus.PENDING });
      zoneRepository.findById.mockResolvedValue(zone);
      routeRepository.findByZoneId.mockResolvedValue([activeRoute]);

      await expect(service.remove('zone-uuid-1')).rejects.toThrow(
        ConflictException,
      );
      expect(zoneRepository.delete).not.toHaveBeenCalled();
    });
  });
});
