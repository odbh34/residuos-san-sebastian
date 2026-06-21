import { PartialType } from '@nestjs/mapped-types';
import { CreateZoneDto } from './create-zone.dto';

/** Datos para actualizar una zona. Todos los campos son opcionales (solo se envía lo que cambia). */
export class UpdateZoneDto extends PartialType(CreateZoneDto) {}
