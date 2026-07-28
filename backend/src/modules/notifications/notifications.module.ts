import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Notification } from './domain/notification.entity';
import { NotificationRepository } from './infrastructure/notification.repository';
import { NOTIFICATION_REPOSITORY } from './domain/notification.repository.interface';
import { NotificationsService } from './application/notifications.service';
import { NotificationsController } from './infrastructure/notifications.controller';
import { NotificationsGateway } from './infrastructure/notifications.gateway';
import { VehicleLocationsModule } from '../vehicle-locations/vehicle-locations.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Notification]),
    VehicleLocationsModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: config.get<string>('JWT_EXPIRES_IN') as unknown as number,
        },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [NotificationsController],
  providers: [
    { provide: NOTIFICATION_REPOSITORY, useClass: NotificationRepository },
    NotificationsService,
    NotificationsGateway,
  ],
  exports: [NotificationsGateway],
})
export class NotificationsModule {}
