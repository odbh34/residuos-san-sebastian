import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule } from '@nestjs/throttler';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { User } from './modules/users/domain/user.entity';
import { Zone } from './modules/zones/domain/zone.entity';
import { Route } from './modules/routes/domain/route.entity';
import { RouteStop } from './modules/route-stops/domain/route-stop.entity';
import { Notification } from './modules/notifications/domain/notification.entity';
import { AuditLog } from './modules/audit/domain/audit-log.entity';
import { Report } from './modules/reports/domain/report.entity';
import { ReportStatusLog } from './modules/reports/domain/report-status-log.entity';
import { VehicleLocation } from './modules/vehicle-locations/domain/vehicle-location.entity';
import { FcmToken } from './modules/notifications/domain/fcm-token.entity';
import { NotificationPreference } from './modules/notifications/domain/notification-preference.entity';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { ZonesModule } from './modules/zones/zones.module';
import { RoutesModule } from './modules/routes/routes.module';
import { RouteStopsModule } from './modules/route-stops/route-stops.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { AuditModule } from './modules/audit/audit.module';
import { ReportsModule } from './modules/reports/reports.module';
import { VehicleLocationsModule } from './modules/vehicle-locations/vehicle-locations.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 30 }]),
    EventEmitterModule.forRoot(),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get<string>('DB_HOST'),
        port: config.get<number>('DB_PORT'),
        username: config.get<string>('DB_USER'),
        password: config.get<string>('DB_PASSWORD'),
        database: config.get<string>('DB_NAME'),
        entities: [
          User,
          Zone,
          Route,
          RouteStop,
          Notification,
          AuditLog,
          Report,
          ReportStatusLog,
          VehicleLocation,
          FcmToken,
          NotificationPreference,
        ],
        synchronize: false,
      }),
      inject: [ConfigService],
    }),
    AuthModule,
    UsersModule,
    ZonesModule,
    RoutesModule,
    RouteStopsModule,
    NotificationsModule,
    AuditModule,
    ReportsModule,
    VehicleLocationsModule,
  ],
})
export class AppModule {}
