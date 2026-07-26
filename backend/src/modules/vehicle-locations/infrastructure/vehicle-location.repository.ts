import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { VehicleLocation } from '../domain/vehicle-location.entity';
import { IVehicleLocationRepository } from '../domain/vehicle-location.repository.interface';

@Injectable()
export class VehicleLocationRepository implements IVehicleLocationRepository {
  constructor(
    @InjectRepository(VehicleLocation)
    private readonly repo: Repository<VehicleLocation>,
  ) {}

  async create(data: Partial<VehicleLocation>): Promise<VehicleLocation> {
    const loc = this.repo.create(data);
    return this.repo.save(loc);
  }

  findLatestByRoute(routeId: string): Promise<VehicleLocation | null> {
    return this.repo.findOne({
      where: { routeId },
      order: { createdAt: 'DESC' },
    });
  }

  findByRoute(routeId: string): Promise<VehicleLocation[]> {
    return this.repo.find({
      where: { routeId },
      order: { createdAt: 'ASC' },
    });
  }
}
