import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthController } from './infrastructure/auth.controller';
import { AuthService } from './application/auth.service';
import { DniQueryService } from './application/dni-query.service';
import { JwtStrategy } from './infrastructure/jwt.strategy';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [
    UsersModule,
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      // eslint-disable-next-line @typescript-eslint/require-await
      useFactory: async (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET'),
        // cast necesario: @nestjs/jwt v11 usa tipo StringValue de ms, el env retorna string
        signOptions: {
          expiresIn: config.get<string>('JWT_EXPIRES_IN') as unknown as number,
        },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, DniQueryService, JwtStrategy],
  exports: [JwtModule],
})
export class AuthModule {}
