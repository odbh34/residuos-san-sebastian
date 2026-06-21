import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ZONE_REPOSITORY } from '../domain/zone.repository.interface';
import type { IZoneRepository } from '../domain/zone.repository.interface';
import { ROUTE_REPOSITORY } from '../../routes/domain/route.repository.interface';
import type { IRouteRepository } from '../../routes/domain/route.repository.interface';
import { RouteStatus } from '../../routes/domain/route.entity';
import { AuditService } from '../../audit/application/audit.service';
import { Zone } from '../domain/zone.entity';
import { CreateZoneDto } from '../infrastructure/dto/create-zone.dto';
import { UpdateZoneDto } from '../infrastructure/dto/update-zone.dto';

@Injectable()
export class ZonesService {
  constructor(
    @Inject(ZONE_REPOSITORY)
    private readonly zoneRepository: IZoneRepository,
    @Inject(ROUTE_REPOSITORY)
    private readonly routeRepository: IRouteRepository,
    private readonly auditService: AuditService,
  ) {}

  findAll(): Promise<Zone[]> {
    return this.zoneRepository.findAll();
  }

  async findById(id: string): Promise<Zone> {
    const zone = await this.zoneRepository.findById(id);
    if (!zone) throw new NotFoundException('Zona no encontrada');
    return zone;
  }

  async create(dto: CreateZoneDto, changedBy?: string): Promise<Zone> {
    const existing = await this.zoneRepository.findByNumber(dto.number);
    if (existing)
      throw new ConflictException(`La Zona ${dto.number} ya existe`);
    const zone = await this.zoneRepository.create(dto);
    await this.auditService.log({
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
      changedBy,
    });
    return zone;
  }

  async update(id: string, dto: UpdateZoneDto, changedBy?: string): Promise<Zone> {
    const zone = await this.zoneRepository.findById(id);
    if (!zone) throw new NotFoundException('Zona no encontrada');

    if (dto.number !== undefined && dto.number !== zone.number) {
      const conflict = await this.zoneRepository.findByNumber(dto.number);
      if (conflict)
        throw new ConflictException(`La Zona ${dto.number} ya existe`);
    }

    const scheduleChanged =
      (dto.collectionDays !== undefined && dto.collectionDays !== zone.collectionDays) ||
      (dto.collectionTime !== undefined && dto.collectionTime !== zone.collectionTime) ||
      (dto.shift !== undefined && dto.shift !== zone.shift);

    if (scheduleChanged) {
      const activeRoutes = await this.routeRepository.findByZoneId(id);
      const hasActive = activeRoutes.some(
        (r) => r.status === RouteStatus.PENDING || r.status === RouteStatus.IN_PROGRESS,
      );
      if (hasActive) {
        const routeNames = activeRoutes
          .filter((r) => r.status === RouteStatus.PENDING || r.status === RouteStatus.IN_PROGRESS)
          .map((r) => `"${r.name}"`)
          .join(', ');
        throw new ConflictException(
          `No se puede cambiar el horario de la zona "${zone.name}" porque tiene rutas activas: ${routeNames}. Finaliza o cancela las rutas antes de modificar el horario.`,
        );
      }
    }

    Object.assign(zone, dto);
    const updated = await this.zoneRepository.save(zone);

    const changedFields: Record<string, unknown> = {};
    if (dto.number !== undefined && dto.number !== zone.number) {
      changedFields.number = { from: zone.number, to: dto.number };
    }
    if (dto.name !== undefined && dto.name !== zone.name) {
      changedFields.name = { from: zone.name, to: dto.name };
    }
    if (dto.collectionDays !== undefined && dto.collectionDays !== zone.collectionDays) {
      changedFields.collectionDays = { from: zone.collectionDays, to: dto.collectionDays };
    }
    if (dto.collectionTime !== undefined && dto.collectionTime !== zone.collectionTime) {
      changedFields.collectionTime = { from: zone.collectionTime, to: dto.collectionTime };
    }
    if (dto.shift !== undefined && dto.shift !== zone.shift) {
      changedFields.shift = { from: zone.shift, to: dto.shift };
    }
    if (dto.neighborhoods !== undefined && JSON.stringify(dto.neighborhoods) !== JSON.stringify(zone.neighborhoods)) {
      changedFields.neighborhoods = { from: zone.neighborhoods, to: dto.neighborhoods };
    }
    if (dto.geometry !== undefined && JSON.stringify(dto.geometry) !== JSON.stringify(zone.geometry)) {
      changedFields.geometry = { from: zone.geometry, to: dto.geometry };
    }

    if (Object.keys(changedFields).length > 0) {
      await this.auditService.log({
        entityType: 'zone',
        entityId: id,
        action: 'UPDATE',
        changes: changedFields,
        changedBy,
      });
    }

    return updated;
  }

  async delete(id: string, changedBy?: string): Promise<void> {
    const zone = await this.zoneRepository.findById(id);
    if (!zone) throw new NotFoundException('Zona no encontrada');

    const activeRoutes = await this.routeRepository.findByZoneId(id);
    const hasActive = activeRoutes.some(
      (r) => r.status === RouteStatus.PENDING || r.status === RouteStatus.IN_PROGRESS,
    );
    if (hasActive) {
      const routeNames = activeRoutes
        .filter((r) => r.status === RouteStatus.PENDING || r.status === RouteStatus.IN_PROGRESS)
        .map((r) => `"${r.name}"`)
        .join(', ');
      throw new ConflictException(
        `No se puede eliminar la zona porque tiene rutas activas: ${routeNames}. ` +
          `Finaliza o elimina las rutas pendientes antes de eliminar la zona.`,
      );
    }

    await this.auditService.log({
      entityType: 'zone',
      entityId: id,
      action: 'DELETE',
      changes: { number: zone.number, name: zone.name },
      changedBy,
    });

    await this.zoneRepository.delete(id);
  }
}
