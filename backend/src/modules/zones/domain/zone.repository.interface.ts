import { Zone } from './zone.entity';

/** Define los métodos para acceder a las zonas en la base de datos. */
export interface IZoneRepository {
  /** Devuelve todas las zonas ordenadas por número. */
  findAll(): Promise<Zone[]>;
  /** Busca una zona por su ID. */
  findById(id: string): Promise<Zone | null>;
  /** Busca una zona por su número. */
  findByNumber(number: number): Promise<Zone | null>;
  /** Crea una zona nueva. */
  create(data: Partial<Zone>): Promise<Zone>;
  /** Guarda los cambios de una zona existente. */
  save(zone: Zone): Promise<Zone>;
  /** Elimina una zona por su ID. */
  delete(id: string): Promise<void>;
}

/** Token de inyección para el repositorio de zonas en NestJS. */
export const ZONE_REPOSITORY = 'ZONE_REPOSITORY';
