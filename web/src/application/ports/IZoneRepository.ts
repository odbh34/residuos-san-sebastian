import type { Zone, Shift } from '../../domain/zone';

/** Datos necesarios para crear una zona desde el frontend. */
export interface CreateZoneDto {
  number: number;
  name: string;
  collectionDays: string;
  collectionTime: string;
  shift: Shift;
  neighborhoods: string[];
  geometry?: Record<string, unknown>;
}

/** Datos para actualizar una zona. Todos los campos son opcionales. */
export type UpdateZoneDto = Partial<CreateZoneDto>;

/** Define los métodos para comunicarse con el backend de zonas. */
export interface IZoneRepository {
  findAll(): Promise<Zone[]>;
  findById(id: string): Promise<Zone>;
  create(dto: CreateZoneDto): Promise<Zone>;
  update(id: string, dto: UpdateZoneDto): Promise<Zone>;
  delete(id: string): Promise<void>;
}
