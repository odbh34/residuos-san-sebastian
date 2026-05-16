import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Route } from './domain/route.entity';
import { RouteRepository } from './infrastructure/route.repository';
import { RoutesService } from './application/routes.service';
import { RoutesController } from './infrastructure/routes.controller';
import { ROUTE_REPOSITORY } from './domain/route.repository.interface';

@Module({
  imports: [TypeOrmModule.forFeature([Route])],
  providers: [
    { provide: ROUTE_REPOSITORY, useClass: RouteRepository },
    RoutesService,
  ],
  controllers: [RoutesController],
  exports: [RoutesService],
})
export class RoutesModule {}
