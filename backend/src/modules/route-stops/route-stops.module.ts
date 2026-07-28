import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RouteStop } from './domain/route-stop.entity';
import { RouteStopRepository } from './infrastructure/route-stop.repository';
import { RouteStopsService } from './application/route-stops.service';
import { RouteStopsController } from './infrastructure/route-stops.controller';
import { ROUTE_STOP_REPOSITORY } from './domain/route-stop.repository.interface';

@Module({
  imports: [TypeOrmModule.forFeature([RouteStop])],
  controllers: [RouteStopsController],
  providers: [
    { provide: ROUTE_STOP_REPOSITORY, useClass: RouteStopRepository },
    RouteStopsService,
  ],
  exports: [RouteStopsService, ROUTE_STOP_REPOSITORY],
})
export class RouteStopsModule {}
