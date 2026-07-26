import { Inject, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  VEHICLE_LOCATION_REPOSITORY,
  IVehicleLocationRepository,
} from '../domain/vehicle-location.repository.interface';
import { VehicleLocation } from '../domain/vehicle-location.entity';
import { CreateVehicleLocationDto } from '../infrastructure/dto/create-vehicle-location.dto';

@Injectable()
export class VehicleLocationsService {
  constructor(
    @Inject(VEHICLE_LOCATION_REPOSITORY)
    private readonly repo: IVehicleLocationRepository,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async create(dto: CreateVehicleLocationDto): Promise<VehicleLocation> {
    const loc = await this.repo.create({
      routeId: dto.routeId,
      latitude: dto.latitude,
      longitude: dto.longitude,
    });
    this.eventEmitter.emit('vehicle.location.updated', {
      routeId: loc.routeId,
      latitude: loc.latitude,
      longitude: loc.longitude,
      createdAt: loc.createdAt,
    });
    return loc;
  }

  findLatest(routeId: string): Promise<VehicleLocation | null> {
    return this.repo.findLatestByRoute(routeId);
  }

  findByRoute(routeId: string): Promise<VehicleLocation[]> {
    return this.repo.findByRoute(routeId);
  }
}
