import { Inject, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  VEHICLE_LOCATION_REPOSITORY,
  IVehicleLocationRepository,
} from '../domain/vehicle-location.repository.interface';
import { VehicleLocation } from '../domain/vehicle-location.entity';
import { CreateVehicleLocationDto } from '../infrastructure/dto/create-vehicle-location.dto';
import { RouteMonitorService } from './route-monitor.service';

@Injectable()
export class VehicleLocationsService {
  constructor(
    @Inject(VEHICLE_LOCATION_REPOSITORY)
    private readonly repo: IVehicleLocationRepository,
    private readonly eventEmitter: EventEmitter2,
    private readonly routeMonitor: RouteMonitorService,
  ) {}

  async create(dto: CreateVehicleLocationDto): Promise<VehicleLocation> {
    const loc = await this.repo.create({
      routeId: dto.routeId,
      latitude: dto.latitude,
      longitude: dto.longitude,
    });

    this.routeMonitor.checkDeviation(loc.routeId, loc.latitude, loc.longitude);
    this.routeMonitor.checkDelay(loc.routeId);

    this.eventEmitter.emit('vehicle.location.updated', {
      routeId: loc.routeId,
      latitude: loc.latitude,
      longitude: loc.longitude,
      createdAt: loc.createdAt,
    });
    return loc;
  }

  async createBatch(
    dtos: CreateVehicleLocationDto[],
  ): Promise<VehicleLocation[]> {
    const locations = await Promise.all(
      dtos.map((dto) =>
        this.repo.create({
          routeId: dto.routeId,
          latitude: dto.latitude,
          longitude: dto.longitude,
        }),
      ),
    );

    if (locations.length > 0) {
      const last = locations[locations.length - 1];
      this.routeMonitor.checkDeviation(
        last.routeId,
        last.latitude,
        last.longitude,
      );
      this.routeMonitor.checkDelay(last.routeId);
      this.eventEmitter.emit('vehicle.location.updated', {
        routeId: last.routeId,
        latitude: last.latitude,
        longitude: last.longitude,
        createdAt: last.createdAt,
      });
    }

    return locations;
  }

  findLatest(routeId: string): Promise<VehicleLocation | null> {
    return this.repo.findLatestByRoute(routeId);
  }

  findByRoute(routeId: string): Promise<VehicleLocation[]> {
    return this.repo.findByRoute(routeId);
  }
}
