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
  ) {}

  findAll(): Promise<Zone[]> {
    return this.zoneRepository.findAll();
  }

  async findById(id: string): Promise<Zone> {
    const zone = await this.zoneRepository.findById(id);
    if (!zone) throw new NotFoundException('Zona no encontrada');
    return zone;
  }

  async create(dto: CreateZoneDto): Promise<Zone> {
    const existing = await this.zoneRepository.findByNumber(dto.number);
    if (existing)
      throw new ConflictException(`La Zona ${dto.number} ya existe`);
    return this.zoneRepository.create(dto);
  }

  async update(id: string, dto: UpdateZoneDto): Promise<Zone> {
    const zone = await this.zoneRepository.findById(id);
    if (!zone) throw new NotFoundException('Zona no encontrada');

    if (dto.number !== undefined && dto.number !== zone.number) {
      const conflict = await this.zoneRepository.findByNumber(dto.number);
      if (conflict)
        throw new ConflictException(`La Zona ${dto.number} ya existe`);
    }

    Object.assign(zone, dto);
    return this.zoneRepository.save(zone);
  }

  async delete(id: string): Promise<void> {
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

    await this.zoneRepository.delete(id);
  }
}
