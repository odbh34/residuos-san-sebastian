import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VehicleLocation } from './domain/vehicle-location.entity';
import { VehicleLocationRepository } from './infrastructure/vehicle-location.repository';
import { VehicleLocationsService } from './application/vehicle-locations.service';
import { VehicleLocationsController } from './infrastructure/vehicle-locations.controller';
import { VEHICLE_LOCATION_REPOSITORY } from './domain/vehicle-location.repository.interface';

@Module({
  imports: [TypeOrmModule.forFeature([VehicleLocation])],
  controllers: [VehicleLocationsController],
  providers: [
    { provide: VEHICLE_LOCATION_REPOSITORY, useClass: VehicleLocationRepository },
    VehicleLocationsService,
  ],
  exports: [VehicleLocationsService],
})
export class VehicleLocationsModule {}
