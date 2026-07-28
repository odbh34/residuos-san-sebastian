import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VehicleLocation } from './domain/vehicle-location.entity';
import { VehicleLocationRepository } from './infrastructure/vehicle-location.repository';
import { VehicleLocationsService } from './application/vehicle-locations.service';
import { VehicleLocationsController } from './infrastructure/vehicle-locations.controller';
import { VEHICLE_LOCATION_REPOSITORY } from './domain/vehicle-location.repository.interface';
import { RouteMonitorService } from './application/route-monitor.service';
import { RouteStopsModule } from '../route-stops/route-stops.module';
import { RoutesModule } from '../routes/routes.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([VehicleLocation]),
    RouteStopsModule,
    RoutesModule,
  ],
  controllers: [VehicleLocationsController],
  providers: [
    {
      provide: VEHICLE_LOCATION_REPOSITORY,
      useClass: VehicleLocationRepository,
    },
    VehicleLocationsService,
    RouteMonitorService,
  ],
  exports: [VehicleLocationsService],
})
export class VehicleLocationsModule {}
