import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './modules/users/domain/user.entity';
import { Zone } from './modules/zones/domain/zone.entity';
import { Route } from './modules/routes/domain/route.entity';
import { RouteStop } from './modules/route-stops/domain/route-stop.entity';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { ZonesModule } from './modules/zones/zones.module';
import { RoutesModule } from './modules/routes/routes.module';
import { RouteStopsModule } from './modules/route-stops/route-stops.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get<string>('DB_HOST'),
        port: config.get<number>('DB_PORT'),
        username: config.get<string>('DB_USER'),
        password: config.get<string>('DB_PASSWORD'),
        database: config.get<string>('DB_NAME'),
        entities: [User, Zone, Route, RouteStop],
        synchronize: false,
      }),
      inject: [ConfigService],
    }),
    AuthModule,
    UsersModule,
    ZonesModule,
    RoutesModule,
    RouteStopsModule,
  ],
})
export class AppModule {}
