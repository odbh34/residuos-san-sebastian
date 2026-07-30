import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Route } from './domain/route.entity';
import { RouteRepository } from './infrastructure/route.repository';
import { RoutesService } from './application/routes.service';
import { RoutesController } from './infrastructure/routes.controller';
import { ROUTE_REPOSITORY } from './domain/route.repository.interface';
import { UsersModule } from '../users/users.module';
import { Zone } from '../zones/domain/zone.entity';
import { Notification } from '../../modules/notifications/domain/notification.entity';
import { NOTIFICATION_REPOSITORY } from '../../modules/notifications/domain/notification.repository.interface';
import { NotificationRepository } from '../../modules/notifications/infrastructure/notification.repository';

@Module({
  imports: [TypeOrmModule.forFeature([Route, Zone, Notification]), UsersModule],
  providers: [
    { provide: ROUTE_REPOSITORY, useClass: RouteRepository },
    { provide: NOTIFICATION_REPOSITORY, useClass: NotificationRepository },
    RoutesService,
  ],
  controllers: [RoutesController],
  exports: [RoutesService, ROUTE_REPOSITORY],
})
export class RoutesModule {}
