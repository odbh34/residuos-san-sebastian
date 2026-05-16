import type { Zone } from '../../domain/zone';

export interface IZoneRepository {
  findAll(): Promise<Zone[]>;
  findById(id: string): Promise<Zone>;
}
