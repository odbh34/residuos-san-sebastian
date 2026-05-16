import { Zone } from './zone.entity';

export interface IZoneRepository {
  findAll(): Promise<Zone[]>;
  findById(id: string): Promise<Zone | null>;
  findByNumber(number: number): Promise<Zone | null>;
  create(data: Partial<Zone>): Promise<Zone>;
  save(zone: Zone): Promise<Zone>;
  delete(id: string): Promise<void>;
}

export const ZONE_REPOSITORY = 'ZONE_REPOSITORY';
