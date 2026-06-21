import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Zone } from './domain/zone.entity';
import { ZoneRepository } from './infrastructure/zone.repository';
import { ZonesService } from './application/zones.service';
import { ZonesController } from './infrastructure/zones.controller';
import { ZONE_REPOSITORY } from './domain/zone.repository.interface';
import { RoutesModule } from '../routes/routes.module';

/** Módulo de zonas. Importa RoutesModule para validar dependencias con rutas. */
@Module({
  imports: [TypeOrmModule.forFeature([Zone]), RoutesModule],
  providers: [
    { provide: ZONE_REPOSITORY, useClass: ZoneRepository },
    ZonesService,
  ],
  controllers: [ZonesController],
  exports: [ZonesService],
})
export class ZonesModule {}
