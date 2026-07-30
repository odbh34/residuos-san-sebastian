import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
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
    private readonly eventEmitter: EventEmitter2,
  ) {}

  /** Devuelve todas las zonas ordenadas por número. */
  findAll(): Promise<Zone[]> {
    return this.zoneRepository.findAll();
  }

  /** Busca una zona por su ID. Lanza error si no existe. */
  async findById(id: string): Promise<Zone> {
    const zone = await this.zoneRepository.findById(id);
    if (!zone) throw new NotFoundException('Zona no encontrada');
    return zone;
  }

  /** Revisa si la zona tiene rutas pendientes o en progreso.
   *  Si las tiene, lanza un error y no permite modificar ni eliminar la zona. */
  private async checkActiveRoutes(
    zoneId: string,
    zoneName: string,
  ): Promise<void> {
    const routes = await this.routeRepository.findByZoneId(zoneId);
    const active = routes.filter(
      (r) =>
        r.status === RouteStatus.PENDING ||
        r.status === RouteStatus.IN_PROGRESS,
    );
    if (active.length > 0) {
      const names = active.map((r) => `"${r.name}"`).join(', ');
      throw new ConflictException(
        `No se puede modificar la zona "${zoneName}" porque tiene rutas activas: ${names}. ` +
          'Finaliza o cancela las rutas antes de continuar.',
      );
    }
  }

  /** Crea una zona. Verifica que el número no esté repetido y registra auditoría. */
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

  /** Actualiza los datos de una zona. Si cambió el horario, valida que no tenga rutas activas. Registra auditoría de los cambios. */
  async update(
    id: string,
    dto: UpdateZoneDto,
    changedBy?: string,
  ): Promise<Zone> {
    const zone = await this.zoneRepository.findById(id);
    if (!zone) throw new NotFoundException('Zona no encontrada');

    if (dto.number !== undefined && dto.number !== zone.number) {
      const conflict = await this.zoneRepository.findByNumber(dto.number);
      if (conflict)
        throw new ConflictException(`La Zona ${dto.number} ya existe`);
    }

    const scheduleChanged =
      (dto.collectionDays !== undefined &&
        dto.collectionDays !== zone.collectionDays) ||
      (dto.collectionTime !== undefined &&
        dto.collectionTime !== zone.collectionTime) ||
      (dto.shift !== undefined && dto.shift !== zone.shift);

    if (scheduleChanged) {
      await this.checkActiveRoutes(id, zone.name);
    }

    const changedFields: Record<string, unknown> = {};
    if (dto.number !== undefined && dto.number !== zone.number) {
      changedFields.number = { from: zone.number, to: dto.number };
    }
    if (dto.name !== undefined && dto.name !== zone.name) {
      changedFields.name = { from: zone.name, to: dto.name };
    }
    if (
      dto.collectionDays !== undefined &&
      dto.collectionDays !== zone.collectionDays
    ) {
      changedFields.collectionDays = {
        from: zone.collectionDays,
        to: dto.collectionDays,
      };
    }
    if (
      dto.collectionTime !== undefined &&
      dto.collectionTime !== zone.collectionTime
    ) {
      changedFields.collectionTime = {
        from: zone.collectionTime,
        to: dto.collectionTime,
      };
    }
    if (dto.shift !== undefined && dto.shift !== zone.shift) {
      changedFields.shift = { from: zone.shift, to: dto.shift };
    }
    if (
      dto.neighborhoods !== undefined &&
      JSON.stringify(dto.neighborhoods) !== JSON.stringify(zone.neighborhoods)
    ) {
      changedFields.neighborhoods = {
        from: zone.neighborhoods,
        to: dto.neighborhoods,
      };
    }
    if (
      dto.geometry !== undefined &&
      JSON.stringify(dto.geometry) !== JSON.stringify(zone.geometry)
    ) {
      changedFields.geometry = { from: zone.geometry, to: dto.geometry };
    }

    Object.assign(zone, dto);
    const updated = await this.zoneRepository.save(zone);

    if (Object.keys(changedFields).length > 0) {
      await this.auditService.log({
        entityType: 'zone',
        entityId: id,
        action: 'UPDATE',
        changes: changedFields,
        changedBy,
      });
    }

    if (scheduleChanged) {
      this.eventEmitter.emit('zone.schedule.changed', {
        zoneId: id,
        zoneNumber: updated.number,
        zoneName: updated.name,
        collectionDays: updated.collectionDays,
        collectionTime: updated.collectionTime,
        shift: updated.shift,
      });
    }

    return updated;
  }

  /** Elimina una zona. Valida que no tenga rutas activas, registra auditoría y la borra de la base de datos. */
  async remove(id: string, changedBy?: string): Promise<void> {
    const zone = await this.zoneRepository.findById(id);
    if (!zone) throw new NotFoundException('Zona no encontrada');

    await this.checkActiveRoutes(id, zone.name);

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
