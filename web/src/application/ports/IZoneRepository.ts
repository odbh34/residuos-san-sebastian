import type { Zone } from '../../domain/zone';

export interface CreateZoneDto {
  number: number;
  name: string;
  collectionDays: string;
  collectionTime: string;
  shift: 'morning' | 'afternoon' | 'night';
  neighborhoods: string[];
  geometry?: Record<string, unknown>;
}

export type UpdateZoneDto = Partial<CreateZoneDto>;

export interface IZoneRepository {
  findAll(): Promise<Zone[]>;
  findById(id: string): Promise<Zone>;
  create(dto: CreateZoneDto): Promise<Zone>;
  update(id: string, dto: UpdateZoneDto): Promise<Zone>;
  delete(id: string): Promise<void>;
}
