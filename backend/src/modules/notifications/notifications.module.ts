import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Notification } from './domain/notification.entity';
import { FcmToken } from './domain/fcm-token.entity';
import { NotificationPreference } from './domain/notification-preference.entity';
import { NotificationRepository } from './infrastructure/notification.repository';
import { FcmTokenRepository } from './infrastructure/fcm-token.repository';
import { NotificationPreferenceRepository } from './infrastructure/notification-preference.repository';
import { NOTIFICATION_REPOSITORY } from './domain/notification.repository.interface';
import { FCM_TOKEN_REPOSITORY } from './domain/fcm-token.repository.interface';
import { NOTIFICATION_PREFERENCE_REPOSITORY } from './domain/notification-preference.repository.interface';
import { NotificationsService } from './application/notifications.service';
import { FcmService } from './application/fcm.service';
import { ProximityService } from './application/proximity.service';
import { NotificationsController } from './infrastructure/notifications.controller';
import { FcmController } from './infrastructure/fcm.controller';
import { NotificationPreferenceController } from './infrastructure/notification-preference.controller';
import { NotificationsGateway } from './infrastructure/notifications.gateway';
import { VehicleLocationsModule } from '../vehicle-locations/vehicle-locations.module';
import { UsersModule } from '../users/users.module';
import { RouteStopsModule } from '../route-stops/route-stops.module';
import { RoutesModule } from '../routes/routes.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Notification, FcmToken, NotificationPreference]),
    VehicleLocationsModule,
    UsersModule,
    RouteStopsModule,
    RoutesModule,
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
  controllers: [
    NotificationsController,
    FcmController,
    NotificationPreferenceController,
  ],
  providers: [
    { provide: NOTIFICATION_REPOSITORY, useClass: NotificationRepository },
    { provide: FCM_TOKEN_REPOSITORY, useClass: FcmTokenRepository },
    {
      provide: NOTIFICATION_PREFERENCE_REPOSITORY,
      useClass: NotificationPreferenceRepository,
    },
    NotificationsService,
    FcmService,
    ProximityService,
    NotificationsGateway,
  ],
  exports: [NotificationsGateway, FcmService],
})
export class NotificationsModule {}
